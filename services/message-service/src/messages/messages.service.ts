import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './entities/message.entity';
import { RoomsService } from '../rooms/rooms.service';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';
import { KAFKA_TOPICS, MSG_PATTERNS } from '../shared/events/kafka-topics';
import { Inject } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { USER_SERVICE_CLIENT } from '../shared/const';
import { firstValueFrom, timeout, catchError, of } from 'rxjs';

export interface PaginatedMessages {
  messages: Message[];
  total: number;
  page: number;
  pages: number;
}

@Injectable()
export class MessagesService implements OnModuleInit {
  private readonly logger = new Logger(MessagesService.name);
  constructor(
    @InjectRepository(Message) private repo: Repository<Message>,
    private rooms: RoomsService,
    private kafka: KafkaProducerService,
    private redis: RedisService,
    @Inject(USER_SERVICE_CLIENT) private readonly userClient: ClientKafka,
  ) {}

  async onModuleInit() {
    // Subscribe to RPC reply topics so we can look up user data
    this.userClient.subscribeToResponseOf(MSG_PATTERNS.USER_FIND_BY_ID);
    await this.userClient
      .connect()
      .catch(err => this.logger.warn(`user-service client not ready: ${err.message}`));
  }

  async send(roomId: string, senderId: string, content: string): Promise<Message> {
    await this.rooms.assertMember(roomId, senderId);
    const msg = this.repo.create({ roomId, senderId, content: content.trim(), readBy: [senderId] });
    const saved = await this.repo.save(msg);

    await this.redis.del(`messages:${roomId}:1:50`);
    await this.rooms.invalidateRoomCache(roomId);

    await this.kafka.emit(KAFKA_TOPICS.MESSAGE_SENT, {
      messageId: saved.id,
      roomId,
      senderId,
      content: saved.content,
      createdAt: saved.createdAt.toISOString(),
    });

    await this.notifyOfflineMembers(roomId, senderId, saved).catch(err =>
      this.logger.error(`notifyOfflineMembers failed: ${err.message}`),
    );

    return saved;
  }

  async getHistory(
    roomId: string,
    reqId: string,
    page = 1,
    limit = 50,
  ): Promise<PaginatedMessages> {
    await this.rooms.assertMember(roomId, reqId);

    const k = `messages:${roomId}:${page}:${limit}`;
    const c = await this.redis.get<PaginatedMessages>(k);
    if (c) return c;

    const [messages, total] = await this.repo.findAndCount({
      where: { roomId, isDeleted: false },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const result = {
      messages: messages.reverse(),
      total,
      page,
      pages: Math.ceil(total / limit),
    };

    await this.redis.set(k, result, page === 1 ? 10 : 120);
    return result;
  }

  async delete(messageId: string, reqId: string): Promise<{ messageId: string; roomId: string }> {
    const msg = await this.repo.findOne({ where: { id: messageId } });
    if (!msg || msg.isDeleted) throw new NotFoundException('Message not found');

    if (msg.senderId !== reqId) {
      const m = await this.rooms.assertMember(msg.roomId, reqId);
      if ((m as any).role !== 'admin')
        throw new ForbiddenException('Cannot delete others messages');
    }

    await this.repo.update(messageId, {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy: reqId,
      content: '[deleted]',
    });
    await this.redis.del(`messages:${msg.roomId}:1:50`);

    await this.kafka.emit(KAFKA_TOPICS.MESSAGE_DELETED, {
      messageId,
      roomId: msg.roomId,
      deletedBy: reqId,
      deletedAt: new Date().toISOString(),
    });

    return { messageId, roomId: msg.roomId };
  }

  async markRead(roomId: string, userId: string): Promise<void> {
    await this.rooms.assertMember(roomId, userId);
    await this.rooms.updateLastRead(roomId, userId);
    await this.repo
      .createQueryBuilder()
      .update()
      .set({ readBy: () => `array_append("readBy",'${userId}')` })
      .where('"roomId"=:roomId AND "isDeleted"=false AND NOT (:uid=ANY("readBy"))', {
        roomId,
        uid: userId,
      })
      .execute();
    await this.kafka.emit(KAFKA_TOPICS.MESSAGE_READ, {
      roomId,
      userId,
      readAt: new Date().toISOString(),
    });
  }

  async getUnreadCount(roomId: string, userId: string): Promise<number> {
    await this.rooms.assertMember(roomId, userId);
    return this.repo
      .createQueryBuilder('m')
      .where('m.roomId=:roomId', { roomId })
      .andWhere('m.isDeleted=false')
      .andWhere('NOT(:uid=ANY(m.readBy))', { uid: userId })
      .getCount();
  }

  private async notifyOfflineMembers(roomId: string, senderId: string, msg: Message) {
    const memberIds = await this.rooms.getMemberIds(roomId);
    const offlineRecipients = memberIds.filter(id => id !== senderId);
    if (!offlineRecipients.length) return;

    // Fetch sender info once
    const sender = await this.fetchUser(senderId);
    const senderName = sender?.displayName || sender?.username || 'Someone';

    for (const recipientId of offlineRecipients) {
      const recipient = await this.fetchUser(recipientId);

      // Skip if user-service is unreachable or user has no email
      if (!recipient?.email) {
        this.logger.warn(
          `[notify] cannot enrich payload for recipientId=${recipientId} — skipping`,
        );
        continue;
      }

      await this.kafka.emit(KAFKA_TOPICS.NOTIFY_NEW_MESSAGE, {
        recipientId,
        recipientEmail: recipient.email,
        recipientName: recipient.displayName || recipient.username,
        senderId,
        senderName,
        roomId,
        preview: msg.content.length > 80 ? msg.content.slice(0, 80) + '…' : msg.content,
        sentAt: msg.createdAt.toISOString(),
      });
    }
  }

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
