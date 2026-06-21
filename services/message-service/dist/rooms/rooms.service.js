"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var RoomsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoomsService = exports.ROOMS_USER_CLIENT = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const microservices_1 = require("@nestjs/microservices");
const rxjs_1 = require("rxjs");
const room_entity_1 = require("./entities/room.entity");
const room_member_entity_1 = require("./entities/room-member.entity");
const kafka_producer_service_1 = require("../kafka/kafka-producer.service");
const redis_service_1 = require("../redis/redis.service");
const kafka_topics_1 = require("../shared/events/kafka-topics");
exports.ROOMS_USER_CLIENT = 'ROOMS_USER_CLIENT';
let RoomsService = RoomsService_1 = class RoomsService {
    constructor(roomRepo, memberRepo, kafka, redis, userClient) {
        this.roomRepo = roomRepo;
        this.memberRepo = memberRepo;
        this.kafka = kafka;
        this.redis = redis;
        this.userClient = userClient;
        this.logger = new common_1.Logger(RoomsService_1.name);
    }
    async onModuleInit() {
        this.userClient.subscribeToResponseOf(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_ID);
        try {
            await this.userClient.connect();
            this.logger.log('Rooms user-service RPC client connected');
        }
        catch (err) {
            this.logger.warn(`Rooms user-service RPC not ready: ${err.message}`);
        }
    }
    async getOrCreateDirect(userId, targetUserId) {
        const existing = await this.roomRepo
            .createQueryBuilder('r')
            .innerJoin('r.members', 'm1', 'm1.userId = :u1', { u1: userId })
            .innerJoin('r.members', 'm2', 'm2.userId = :u2', { u2: targetUserId })
            .where('r.type = :t', { t: 'direct' })
            .getOne();
        if (existing)
            return this.findByIdOrFail(existing.id);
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
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.ROOM_CREATED, {
            roomId: room.id,
            type: 'direct',
            createdBy: userId,
            memberIds: [userId, targetUserId],
            createdAt: new Date().toISOString(),
        });
        return this.findByIdOrFail(room.id);
    }
    async createGroup(name, description, memberIds, creatorId) {
        const room = this.roomRepo.create({
            name,
            description,
            type: 'group',
            createdById: creatorId,
        });
        await this.roomRepo.save(room);
        const all = [...new Set([creatorId, ...memberIds])];
        await this.memberRepo.save(all.map(uid => this.memberRepo.create({
            roomId: room.id,
            userId: uid,
            role: uid === creatorId ? 'admin' : 'member',
        })));
        await Promise.all(all.map(uid => this.invalidateUserRoomsCache(uid)));
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.ROOM_CREATED, {
            roomId: room.id,
            type: 'group',
            createdBy: creatorId,
            memberIds: all,
            createdAt: new Date().toISOString(),
        });
        return this.findByIdOrFail(room.id);
    }
    async getRoomsForUser(userId) {
        const k = `rooms:user:${userId}`;
        const cached = await this.redis.get(k);
        if (cached)
            return cached;
        const rooms = await this.roomRepo
            .createQueryBuilder('r')
            .innerJoin('r.members', 'my', 'my.userId = :uid', { uid: userId })
            .leftJoinAndSelect('r.members', 'all')
            .orderBy('r.updatedAt', 'DESC')
            .getMany();
        await this.redis.set(k, rooms, 30);
        return rooms;
    }
    async findByIdOrFail(roomId) {
        const r = await this.roomRepo.findOne({
            where: { id: roomId },
            relations: ['members'],
        });
        if (!r)
            throw new common_1.NotFoundException(`Room ${roomId} not found`);
        return r;
    }
    async assertMember(roomId, userId) {
        const m = await this.memberRepo.findOne({ where: { roomId, userId } });
        if (!m)
            throw new common_1.ForbiddenException('Not a member of this room');
        return m;
    }
    async getMemberIds(roomId) {
        const ms = await this.memberRepo.find({
            where: { roomId },
            select: ['userId'],
        });
        return ms.map(m => m.userId);
    }
    async getMembersEnriched(roomId, requesterId) {
        await this.assertMember(roomId, requesterId);
        const members = await this.memberRepo.find({ where: { roomId } });
        const enriched = await Promise.all(members.map(async (m) => {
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
        }));
        return enriched;
    }
    async updateLastRead(roomId, userId) {
        await this.memberRepo.update({ roomId, userId }, { lastReadAt: new Date() });
    }
    async addMember(roomId, userId, reqId) {
        const room = await this.findByIdOrFail(roomId);
        if (room.type === 'direct')
            throw new common_1.ForbiddenException('Cannot add members to a direct room');
        const req = await this.memberRepo.findOne({
            where: { roomId, userId: reqId },
        });
        if (!req || req.role !== 'admin')
            throw new common_1.ForbiddenException('Only admins can add members');
        if (await this.memberRepo.findOne({ where: { roomId, userId } })) {
            throw new common_1.ConflictException('User is already a member');
        }
        const m = this.memberRepo.create({ roomId, userId, role: 'member' });
        await this.memberRepo.save(m);
        await this.invalidateUserRoomsCache(userId);
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.ROOM_MEMBER_JOINED, {
            roomId,
            userId,
            joinedAt: new Date().toISOString(),
        });
        return m;
    }
    async removeMember(roomId, userId, reqId) {
        const room = await this.findByIdOrFail(roomId);
        if (room.type === 'direct')
            throw new common_1.ForbiddenException('Cannot remove from a direct room');
        if (userId !== reqId) {
            const req = await this.memberRepo.findOne({
                where: { roomId, userId: reqId },
            });
            if (!req || req.role !== 'admin')
                throw new common_1.ForbiddenException('Only admins can remove members');
        }
        await this.memberRepo.delete({ roomId, userId });
        await this.invalidateUserRoomsCache(userId);
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.ROOM_MEMBER_LEFT, {
            roomId,
            userId,
            leftAt: new Date().toISOString(),
        });
    }
    async invalidateUserRoomsCache(userId) {
        await this.redis.del(`rooms:user:${userId}`);
    }
    async invalidateRoomCache(roomId) {
        const ids = await this.getMemberIds(roomId);
        await Promise.all([
            ...ids.map(uid => this.redis.del(`rooms:user:${uid}`)),
            this.redis.delPattern(`messages:${roomId}:*`),
        ]);
    }
    async fetchUser(userId) {
        try {
            return await (0, rxjs_1.firstValueFrom)(this.userClient.send(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_ID, { id: userId }).pipe((0, rxjs_1.timeout)(4000), (0, rxjs_1.catchError)(() => (0, rxjs_1.of)(null))));
        }
        catch {
            return null;
        }
    }
};
exports.RoomsService = RoomsService;
exports.RoomsService = RoomsService = RoomsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(room_entity_1.Room)),
    __param(1, (0, typeorm_1.InjectRepository)(room_member_entity_1.RoomMember)),
    __param(4, (0, common_1.Inject)(exports.ROOMS_USER_CLIENT)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        kafka_producer_service_1.KafkaProducerService,
        redis_service_1.RedisService,
        microservices_1.ClientKafka])
], RoomsService);
//# sourceMappingURL=rooms.service.js.map