import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Message } from './entities/message.entity';
import { RoomsService } from '../rooms/rooms.service';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';
import { ClientKafka } from '@nestjs/microservices';
export interface PaginatedMessages {
    messages: Message[];
    total: number;
    page: number;
    pages: number;
}
export declare class MessagesService implements OnModuleInit {
    private repo;
    private rooms;
    private kafka;
    private redis;
    private readonly userClient;
    private readonly logger;
    constructor(repo: Repository<Message>, rooms: RoomsService, kafka: KafkaProducerService, redis: RedisService, userClient: ClientKafka);
    onModuleInit(): Promise<void>;
    send(roomId: string, senderId: string, content: string): Promise<Message>;
    getHistory(roomId: string, reqId: string, page?: number, limit?: number): Promise<PaginatedMessages>;
    delete(messageId: string, reqId: string): Promise<{
        messageId: string;
        roomId: string;
    }>;
    markRead(roomId: string, userId: string): Promise<void>;
    getUnreadCount(roomId: string, userId: string): Promise<number>;
    private notifyOfflineMembers;
    private fetchUser;
}
