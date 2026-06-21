import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
  Inject,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, of } from 'rxjs';
import { Room } from './entities/room.entity';
import { RoomMember } from './entities/room-member.entity';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';
import { KAFKA_TOPICS, MSG_PATTERNS } from '../shared/events/kafka-topics';

export const ROOMS_USER_CLIENT = 'ROOMS_USER_CLIENT';

@Injectable()
export class RoomsService implements OnModuleInit {
  private readonly logger = new Logger(RoomsService.name);

  constructor(
    @InjectRepository(Room) private roomRepo: Repository<Room>,
    @InjectRepository(RoomMember) private memberRepo: Repository<RoomMember>,
    private kafka: KafkaProducerService,
    private redis: RedisService,
    @Inject(ROOMS_USER_CLIENT) private userClient: ClientKafka,
  ) {}

  async onModuleInit() {
    this.userClient.subscribeToResponseOf(MSG_PATTERNS.USER_FIND_BY_ID);
    try {
      await this.userClient.connect();
      this.logger.log('Rooms user-service RPC client connected');
    } catch (err: any) {
      this.logger.warn(`Rooms user-service RPC not ready: ${err.message}`);
    }
  }

  // ── Create ──────────────────────────────────────────────────────────────────

  async getOrCreateDirect(userId: string, targetUserId: string): Promise<Room> {
    const existing = await this.roomRepo
      .createQueryBuilder('r')
      .innerJoin('r.members', 'm1', 'm1.userId = :u1', { u1: userId })
      .innerJoin('r.members', 'm2', 'm2.userId = :u2', { u2: targetUserId })
      .where('r.type = :t', { t: 'direct' })
      .getOne();
    if (existing) return this.findByIdOrFail(existing.id);

    const room = this.roomRepo.create({ type: 'direct', createdById: userId });
    await this.roomRepo.save(room);
    await this.memberRepo.save([
      this.memberRepo.create({ roomId: room.id, userId, role: 'admin' }),
      this.memberRepo.create({
        roomId: room.id,
        userId: targetUserId,
        role: 'member',
      }),
    ]);
    await Promise.all([
      this.invalidateUserRoomsCache(userId),
      this.invalidateUserRoomsCache(targetUserId),
    ]);
    await this.kafka.emit(KAFKA_TOPICS.ROOM_CREATED, {
      roomId: room.id,
      type: 'direct',
      createdBy: userId,
      memberIds: [userId, targetUserId],
      createdAt: new Date().toISOString(),
    });
    return this.findByIdOrFail(room.id);
  }

  async createGroup(
    name: string,
    description: string | undefined,
    memberIds: string[],
    creatorId: string,
  ): Promise<Room> {
    const room = this.roomRepo.create({
      name,
      description,
      type: 'group',
      createdById: creatorId,
    });
    await this.roomRepo.save(room);
    const all = [...new Set([creatorId, ...memberIds])];
    await this.memberRepo.save(
      all.map(uid =>
        this.memberRepo.create({
          roomId: room.id,
          userId: uid,
          role: uid === creatorId ? 'admin' : 'member',
        }),
      ),
    );
    await Promise.all(all.map(uid => this.invalidateUserRoomsCache(uid)));
    await this.kafka.emit(KAFKA_TOPICS.ROOM_CREATED, {
      roomId: room.id,
      type: 'group',
      createdBy: creatorId,
      memberIds: all,
      createdAt: new Date().toISOString(),
    });
    return this.findByIdOrFail(room.id);
  }

  // ── Read ────────────────────────────────────────────────────────────────────

  async getRoomsForUser(userId: string): Promise<Room[]> {
    const k = `rooms:user:${userId}`;
    const cached = await this.redis.get<Room[]>(k);
    if (cached) return cached;

    const rooms = await this.roomRepo
      .createQueryBuilder('r')
      .innerJoin('r.members', 'my', 'my.userId = :uid', { uid: userId })
      .leftJoinAndSelect('r.members', 'all')
      .orderBy('r.updatedAt', 'DESC')
      .getMany();

    await this.redis.set(k, rooms, 30);
    return rooms;
  }

  async findByIdOrFail(roomId: string): Promise<Room> {
    const r = await this.roomRepo.findOne({
      where: { id: roomId },
      relations: ['members'],
    });
    if (!r) throw new NotFoundException(`Room ${roomId} not found`);
    return r;
  }

  async assertMember(roomId: string, userId: string): Promise<RoomMember> {
    const m = await this.memberRepo.findOne({ where: { roomId, userId } });
    if (!m) throw new ForbiddenException('Not a member of this room');
    return m;
  }

  async getMemberIds(roomId: string): Promise<string[]> {
    const ms = await this.memberRepo.find({
      where: { roomId },
      select: ['userId'],
    });
    return ms.map(m => m.userId);
  }

  /**
   * Returns members enriched with user profile data from user-service.
   * Used by GET /rooms/:id/members so the frontend has display names,
   * avatars, and online status without a separate per-user API call.
   */
  async getMembersEnriched(roomId: string, requesterId: string): Promise<any[]> {
    await this.assertMember(roomId, requesterId);

    const members = await this.memberRepo.find({ where: { roomId } });

    // Fetch user profiles in parallel from user-service via Kafka RPC
    const enriched = await Promise.all(
      members.map(async m => {
        const user = await this.fetchUser(m.userId);
        return {
          id: m.id,
          userId: m.userId,
          roomId: m.roomId,
          role: m.role,
          lastReadAt: m.lastReadAt,
          joinedAt: m.joinedAt,
          user: user
            ? {
                id: user.id,
                username: user.username,
                displayName: user.displayName,
                avatarUrl: user.avatarUrl,
                status: user.status,
                isEmailVerified: user.isEmailVerified,
              }
            : null,
        };
      }),
    );

    return enriched;
  }

  async updateLastRead(roomId: string, userId: string): Promise<void> {
    await this.memberRepo.update({ roomId, userId }, { lastReadAt: new Date() });
  }

  // ── Membership ──────────────────────────────────────────────────────────────

  async addMember(roomId: string, userId: string, reqId: string): Promise<RoomMember> {
    const room = await this.findByIdOrFail(roomId);
    if (room.type === 'direct') throw new ForbiddenException('Cannot add members to a direct room');
    const req = await this.memberRepo.findOne({
      where: { roomId, userId: reqId },
    });
    if (!req || req.role !== 'admin') throw new ForbiddenException('Only admins can add members');
    if (await this.memberRepo.findOne({ where: { roomId, userId } })) {
      throw new ConflictException('User is already a member');
    }
    const m = this.memberRepo.create({ roomId, userId, role: 'member' });
    await this.memberRepo.save(m);
    await this.invalidateUserRoomsCache(userId);
    await this.kafka.emit(KAFKA_TOPICS.ROOM_MEMBER_JOINED, {
      roomId,
      userId,
      joinedAt: new Date().toISOString(),
    });
    return m;
  }

  async removeMember(roomId: string, userId: string, reqId: string): Promise<void> {
    const room = await this.findByIdOrFail(roomId);
    if (room.type === 'direct') throw new ForbiddenException('Cannot remove from a direct room');
    if (userId !== reqId) {
      const req = await this.memberRepo.findOne({
        where: { roomId, userId: reqId },
      });
      if (!req || req.role !== 'admin')
        throw new ForbiddenException('Only admins can remove members');
    }
    await this.memberRepo.delete({ roomId, userId });
    await this.invalidateUserRoomsCache(userId);
    await this.kafka.emit(KAFKA_TOPICS.ROOM_MEMBER_LEFT, {
      roomId,
      userId,
      leftAt: new Date().toISOString(),
    });
  }

  // ── Cache ───────────────────────────────────────────────────────────────────

  async invalidateUserRoomsCache(userId: string): Promise<void> {
    await this.redis.del(`rooms:user:${userId}`);
  }

  async invalidateRoomCache(roomId: string): Promise<void> {
    const ids = await this.getMemberIds(roomId);
    await Promise.all([
      ...ids.map(uid => this.redis.del(`rooms:user:${uid}`)),
      this.redis.delPattern(`messages:${roomId}:*`),
    ]);
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private async fetchUser(userId: string): Promise<any | null> {
    try {
      return await firstValueFrom(
        this.userClient.send(MSG_PATTERNS.USER_FIND_BY_ID, { id: userId }).pipe(
          timeout(4000),
          catchError(() => of(null)),
        ),
      );
    } catch {
      return null;
    }
  }
}
