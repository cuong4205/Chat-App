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
var MessagesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessagesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const message_entity_1 = require("./entities/message.entity");
const rooms_service_1 = require("../rooms/rooms.service");
const kafka_producer_service_1 = require("../kafka/kafka-producer.service");
const redis_service_1 = require("../redis/redis.service");
const kafka_topics_1 = require("../shared/events/kafka-topics");
const common_2 = require("@nestjs/common");
const microservices_1 = require("@nestjs/microservices");
const const_1 = require("../shared/const");
const rxjs_1 = require("rxjs");
let MessagesService = MessagesService_1 = class MessagesService {
    constructor(repo, rooms, kafka, redis, userClient) {
        this.repo = repo;
        this.rooms = rooms;
        this.kafka = kafka;
        this.redis = redis;
        this.userClient = userClient;
        this.logger = new common_1.Logger(MessagesService_1.name);
    }
    async onModuleInit() {
        this.userClient.subscribeToResponseOf(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_ID);
        await this.userClient
            .connect()
            .catch(err => this.logger.warn(`user-service client not ready: ${err.message}`));
    }
    async send(roomId, senderId, content) {
        await this.rooms.assertMember(roomId, senderId);
        const msg = this.repo.create({ roomId, senderId, content: content.trim(), readBy: [senderId] });
        const saved = await this.repo.save(msg);
        await this.redis.del(`messages:${roomId}:1:50`);
        await this.rooms.invalidateRoomCache(roomId);
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.MESSAGE_SENT, {
            messageId: saved.id,
            roomId,
            senderId,
            content: saved.content,
            createdAt: saved.createdAt.toISOString(),
        });
        await this.notifyOfflineMembers(roomId, senderId, saved).catch(err => this.logger.error(`notifyOfflineMembers failed: ${err.message}`));
        return saved;
    }
    async getHistory(roomId, reqId, page = 1, limit = 50) {
        await this.rooms.assertMember(roomId, reqId);
        const k = `messages:${roomId}:${page}:${limit}`;
        const c = await this.redis.get(k);
        if (c)
            return c;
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
    async delete(messageId, reqId) {
        const msg = await this.repo.findOne({ where: { id: messageId } });
        if (!msg || msg.isDeleted)
            throw new common_1.NotFoundException('Message not found');
        if (msg.senderId !== reqId) {
            const m = await this.rooms.assertMember(msg.roomId, reqId);
            if (m.role !== 'admin')
                throw new common_1.ForbiddenException('Cannot delete others messages');
        }
        await this.repo.update(messageId, {
            isDeleted: true,
            deletedAt: new Date(),
            deletedBy: reqId,
            content: '[deleted]',
        });
        await this.redis.del(`messages:${msg.roomId}:1:50`);
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.MESSAGE_DELETED, {
            messageId,
            roomId: msg.roomId,
            deletedBy: reqId,
            deletedAt: new Date().toISOString(),
        });
        return { messageId, roomId: msg.roomId };
    }
    async markRead(roomId, userId) {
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
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.MESSAGE_READ, {
            roomId,
            userId,
            readAt: new Date().toISOString(),
        });
    }
    async getUnreadCount(roomId, userId) {
        await this.rooms.assertMember(roomId, userId);
        return this.repo
            .createQueryBuilder('m')
            .where('m.roomId=:roomId', { roomId })
            .andWhere('m.isDeleted=false')
            .andWhere('NOT(:uid=ANY(m.readBy))', { uid: userId })
            .getCount();
    }
    async notifyOfflineMembers(roomId, senderId, msg) {
        const memberIds = await this.rooms.getMemberIds(roomId);
        const offlineRecipients = memberIds.filter(id => id !== senderId);
        if (!offlineRecipients.length)
            return;
        const sender = await this.fetchUser(senderId);
        const senderName = sender?.displayName || sender?.username || 'Someone';
        for (const recipientId of offlineRecipients) {
            const recipient = await this.fetchUser(recipientId);
            if (!recipient?.email) {
                this.logger.warn(`[notify] cannot enrich payload for recipientId=${recipientId} — skipping`);
                continue;
            }
            await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.NOTIFY_NEW_MESSAGE, {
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
    async fetchUser(userId) {
        try {
            return await (0, rxjs_1.firstValueFrom)(this.userClient.send(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_ID, { id: userId }).pipe((0, rxjs_1.timeout)(4000), (0, rxjs_1.catchError)(() => (0, rxjs_1.of)(null))));
        }
        catch {
            return null;
        }
    }
};
exports.MessagesService = MessagesService;
exports.MessagesService = MessagesService = MessagesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(message_entity_1.Message)),
    __param(4, (0, common_2.Inject)(const_1.USER_SERVICE_CLIENT)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        rooms_service_1.RoomsService,
        kafka_producer_service_1.KafkaProducerService,
        redis_service_1.RedisService,
        microservices_1.ClientKafka])
], MessagesService);
//# sourceMappingURL=messages.service.js.map