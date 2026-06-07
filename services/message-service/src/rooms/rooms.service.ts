import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './entities/room.entity';
import { RoomMember } from './entities/room-member.entity';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';
import { KAFKA_TOPICS } from '../shared/events/kafka-topics';

@Injectable()
export class RoomsService {
  private readonly logger = new Logger(RoomsService.name);
  constructor(
    @InjectRepository(Room) private roomRepo: Repository<Room>,
    @InjectRepository(RoomMember) private memberRepo: Repository<RoomMember>,
    private kafka: KafkaProducerService,
    private redis: RedisService,
  ) {}

  async getAllRoom(): Promise<Room[]> {
    return await this.roomRepo
      .createQueryBuilder('room')
      .leftJoinAndSelect('room.members', 'member')
      .getMany();
  }

  async getOrCreateDirect(userId: string, targetUserId: string): Promise<Room> {
    const ex = await this.roomRepo
      .createQueryBuilder('r')
      .innerJoin('r.members', 'm1', 'm1.userId=:u1', { u1: userId })
      .innerJoin('r.members', 'm2', 'm2.userId=:u2', { u2: targetUserId })
      .where('r.type=:t', { t: 'direct' })
      .getOne();
    if (ex) return ex;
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

  async getRoomsForUser(userId: string): Promise<Room[]> {
    const k = `rooms:user:${userId}`;
    const c = await this.redis.get<Room[]>(k);
    if (c) return c;
    const rooms = await this.roomRepo
      .createQueryBuilder('r')
      .innerJoin('r.members', 'my', 'my.userId=:uid', { uid: userId })
      .leftJoinAndSelect('r.members', 'all')
      .orderBy('r.updatedAt', 'DESC')
      .getMany();
    await this.redis.set(k, rooms, 30);
    return rooms;
  }

  async findByIdOrFail(id: string): Promise<Room> {
    const r = await this.roomRepo.findOne({
      where: { id },
      relations: ['members'],
    });
    if (!r) throw new NotFoundException(`Room ${id} not found`);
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

  async updateLastRead(roomId: string, userId: string) {
    await this.memberRepo.update({ roomId, userId }, { lastReadAt: new Date() });
  }

  async addMember(roomId: string, userId: string, reqId: string): Promise<RoomMember> {
    const room = await this.findByIdOrFail(roomId);
    if (room.type === 'direct') throw new ForbiddenException('Cannot add to direct room');
    const req = await this.memberRepo.findOne({
      where: { roomId, userId: reqId },
    });
    if (!req || req.role !== 'admin') throw new ForbiddenException('Only admins can add members');
    if (await this.memberRepo.findOne({ where: { roomId, userId } }))
      throw new ConflictException('Already a member');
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
    if (room.type === 'direct') throw new ForbiddenException('Cannot remove from direct room');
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

  async invalidateUserRoomsCache(userId: string) {
    await this.redis.del(`rooms:user:${userId}`);
  }

  async invalidateRoomCache(roomId: string) {
    const ids = await this.getMemberIds(roomId);
    await Promise.all([
      ...ids.map(uid => this.redis.del(`rooms:user:${uid}`)),
      this.redis.delPattern(`messages:${roomId}:*`),
    ]);
  }
}
