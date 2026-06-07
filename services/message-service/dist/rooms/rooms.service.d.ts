import { Repository } from 'typeorm';
import { Room } from './entities/room.entity';
import { RoomMember } from './entities/room-member.entity';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';
export declare class RoomsService {
    private roomRepo;
    private memberRepo;
    private kafka;
    private redis;
    private readonly logger;
    constructor(roomRepo: Repository<Room>, memberRepo: Repository<RoomMember>, kafka: KafkaProducerService, redis: RedisService);
    getAllRoom(): Promise<Room[]>;
    getOrCreateDirect(userId: string, targetUserId: string): Promise<Room>;
    createGroup(name: string, description: string | undefined, memberIds: string[], creatorId: string): Promise<Room>;
    getRoomsForUser(userId: string): Promise<Room[]>;
    findByIdOrFail(id: string): Promise<Room>;
    assertMember(roomId: string, userId: string): Promise<RoomMember>;
    getMemberIds(roomId: string): Promise<string[]>;
    updateLastRead(roomId: string, userId: string): Promise<void>;
    addMember(roomId: string, userId: string, reqId: string): Promise<RoomMember>;
    removeMember(roomId: string, userId: string, reqId: string): Promise<void>;
    invalidateUserRoomsCache(userId: string): Promise<void>;
    invalidateRoomCache(roomId: string): Promise<void>;
}
