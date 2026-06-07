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
var MessagesKafkaController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessagesKafkaController = void 0;
const common_1 = require("@nestjs/common");
const microservices_1 = require("@nestjs/microservices");
const kafka_topics_1 = require("../shared/events/kafka-topics");
const rooms_service_1 = require("../rooms/rooms.service");
const chat_gateway_1 = require("../gateway/chat.gateway");
let MessagesKafkaController = MessagesKafkaController_1 = class MessagesKafkaController {
    constructor(roomsService, gateway) {
        this.roomsService = roomsService;
        this.gateway = gateway;
        this.logger = new common_1.Logger(MessagesKafkaController_1.name);
    }
    async onUserUpdated(payload) {
        const { userId, changes } = payload;
        const visibleFields = ['displayName', 'avatarUrl', 'status'];
        const hasVisibleChange = visibleFields.some(f => f in changes);
        if (!hasVisibleChange)
            return;
        this.logger.debug(`[Event] user.updated → bust room caches for userId=${userId}`);
        try {
            const rooms = await this.roomsService.getRoomsForUser(userId);
            await Promise.all(rooms.map(r => this.roomsService.invalidateRoomCache(r.id)));
            this.gateway.broadcastUserUpdated(userId, changes);
        }
        catch (err) {
            this.logger.error(`onUserUpdated failed: ${err.message}`);
        }
    }
    async onSessionRevoked(payload) {
        this.logger.log(`[Event] auth.session.revoked reason=${payload.reason} userId=${payload.userId}`);
        if (payload.reason === 'token_rotation')
            return;
        this.gateway.disconnectUser(payload.userId, payload.reason);
    }
    async onMemberJoined(payload) {
        this.logger.debug(`[Event] room.member.joined roomId=${payload.roomId} userId=${payload.userId}`);
        this.gateway.joinUserToRoom(payload.userId, payload.roomId);
        this.gateway.emitToRoom(payload.roomId, 'room:member_joined', {
            roomId: payload.roomId,
            userId: payload.userId,
            joinedAt: payload.joinedAt,
        });
    }
    async onMemberLeft(payload) {
        this.logger.debug(`[Event] room.member.left roomId=${payload.roomId} userId=${payload.userId}`);
        this.gateway.leaveUserFromRoom(payload.userId, payload.roomId);
        this.gateway.emitToRoom(payload.roomId, 'room:member_left', {
            roomId: payload.roomId,
            userId: payload.userId,
            leftAt: payload.leftAt,
        });
    }
    async onMessageSent(payload) {
        this.logger.debug(`[Event] message.sent msgId=${payload.messageId} roomId=${payload.roomId}`);
    }
    async onMessageDeleted(payload) {
        console.log('Received message.deleted event:', payload);
        this.logger.debug(`[Event] message.deleted msgId=${payload.messageId}`);
    }
    async onMessageRead(payload) {
        this.logger.debug(`[Event] message.read roomId=${payload.roomId} userId=${payload.userId}`);
    }
    async onRoomCreated(payload) {
        this.logger.debug(`[Event] room.created roomId=${payload.roomId} type=${payload.type}`);
        for (const userId of payload.memberIds) {
            this.gateway.joinUserToRoom(userId, payload.roomId);
        }
        this.gateway.emitToRoom(payload.roomId, 'room:created', {
            roomId: payload.roomId,
            type: payload.type,
        });
    }
};
exports.MessagesKafkaController = MessagesKafkaController;
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.USER_UPDATED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onUserUpdated", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.AUTH_SESSION_REVOKED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onSessionRevoked", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.ROOM_MEMBER_JOINED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onMemberJoined", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.ROOM_MEMBER_LEFT),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onMemberLeft", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.MESSAGE_SENT),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onMessageSent", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.MESSAGE_DELETED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onMessageDeleted", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.MESSAGE_READ),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onMessageRead", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.ROOM_CREATED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MessagesKafkaController.prototype, "onRoomCreated", null);
exports.MessagesKafkaController = MessagesKafkaController = MessagesKafkaController_1 = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [rooms_service_1.RoomsService,
        chat_gateway_1.ChatGateway])
], MessagesKafkaController);
//# sourceMappingURL=kafka-consumer.controller.js.map