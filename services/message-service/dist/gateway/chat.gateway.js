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
var ChatGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const common_1 = require("@nestjs/common");
const socket_io_1 = require("socket.io");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const redis_adapter_1 = require("@socket.io/redis-adapter");
const messages_service_1 = require("../messages/messages.service");
const rooms_service_1 = require("../rooms/rooms.service");
const redis_service_1 = require("../redis/redis.service");
let ChatGateway = ChatGateway_1 = class ChatGateway {
    constructor(jwt, cfg, msgs, rooms, redis) {
        this.jwt = jwt;
        this.cfg = cfg;
        this.msgs = msgs;
        this.rooms = rooms;
        this.redis = redis;
        this.logger = new common_1.Logger(ChatGateway_1.name);
        this.userSockets = new Map();
    }
    async afterInit(server) {
        if (this.redis.isConnected()) {
            try {
                const pub = this.redis.client.duplicate();
                const sub = this.redis.client.duplicate();
                await Promise.all([pub.connect(), sub.connect()]);
                server.adapter((0, redis_adapter_1.createAdapter)(pub, sub));
                this.logger.log('Redis adapter attached');
            }
            catch (e) {
                this.logger.warn(`Redis adapter failed: ${e.message}`);
            }
        }
        this.logger.log('WS Gateway ready on /ws');
    }
    async handleConnection(client) {
        try {
            const token = client.handshake.auth?.token ||
                client.handshake.headers?.authorization?.replace('Bearer ', '');
            if (!token) {
                client.disconnect();
                return;
            }
            const p = await this.jwt.verifyAsync(token, { secret: this.cfg.get('JWT_SECRET') });
            client.data = { userId: p.sub, email: p.email, username: p.username };
            if (!this.userSockets.has(p.sub))
                this.userSockets.set(p.sub, new Set());
            this.userSockets.get(p.sub).add(client.id);
            const rooms = await this.rooms.getRoomsForUser(p.sub);
            rooms.forEach((r) => client.join(`room:${r.id}`));
            this.server.emit('user:online', { userId: p.sub });
            this.logger.log(`Connected: ${p.username} (${client.id})`);
        }
        catch (e) {
            this.logger.warn(`WS auth: ${e.message}`);
            client.disconnect();
        }
    }
    async handleDisconnect(client) {
        const uid = client.data?.userId;
        if (!uid)
            return;
        const s = this.userSockets.get(uid);
        if (s) {
            s.delete(client.id);
            if (s.size === 0) {
                this.userSockets.delete(uid);
                this.server.emit('user:offline', { userId: uid });
            }
        }
        this.logger.log(`Disconnected: ${client.data?.username}`);
    }
    async onSend(c, d) {
        this.assertAuth(c);
        if (!d?.content?.trim() || d.content.length > 4000)
            throw new websockets_1.WsException('Invalid content');
        const msg = await this.msgs.send(d.roomId, c.data.userId, d.content);
        this.server.to(`room:${d.roomId}`).emit('message:new', msg);
        return { ok: true, messageId: msg.id };
    }
    async onDelete(c, d) {
        this.assertAuth(c);
        const r = await this.msgs.delete(d.messageId, c.data.userId);
        this.server.to(`room:${r.roomId}`).emit('message:deleted', r);
        console.log(`delete`);
        return { ok: true };
    }
    async onRead(c, d) {
        this.assertAuth(c);
        await this.msgs.markRead(d.roomId, c.data.userId);
        c.to(`room:${d.roomId}`).emit('message:read', { roomId: d.roomId, userId: c.data.userId });
        return { ok: true };
    }
    onTypingStart(c, d) {
        this.assertAuth(c);
        c.to(`room:${d.roomId}`).emit('typing:start', {
            roomId: d.roomId,
            userId: c.data.userId,
            username: c.data.username,
        });
    }
    onTypingStop(c, d) {
        this.assertAuth(c);
        c.to(`room:${d.roomId}`).emit('typing:stop', { roomId: d.roomId, userId: c.data.userId });
    }
    onJoin(c, d) {
        this.assertAuth(c);
        c.join(`room:${d.roomId}`);
        return { ok: true };
    }
    onLeave(c, d) {
        this.assertAuth(c);
        c.leave(`room:${d.roomId}`);
        return { ok: true };
    }
    assertAuth(c) {
        if (!c.data?.userId)
            throw new websockets_1.WsException('Unauthorized');
    }
    disconnectUser(userId, reason) {
        const sockets = this.userSockets.get(userId);
        if (!sockets || sockets.size === 0)
            return;
        sockets.forEach(sid => {
            const socket = this.server.sockets.sockets.get(sid);
            if (socket) {
                socket.emit('force:disconnect', { reason });
                socket.disconnect(true);
            }
        });
        this.userSockets.delete(userId);
        this.logger.log(`Force-disconnected userId=${userId} reason=${reason}`);
    }
    joinUserToRoom(userId, roomId) {
        const sockets = this.userSockets.get(userId);
        if (!sockets)
            return;
        sockets.forEach(sid => {
            const socket = this.server.sockets.sockets.get(sid);
            if (socket)
                socket.join(`room:${roomId}`);
        });
    }
    leaveUserFromRoom(userId, roomId) {
        const sockets = this.userSockets.get(userId);
        if (!sockets)
            return;
        sockets.forEach(sid => {
            const socket = this.server.sockets.sockets.get(sid);
            if (socket)
                socket.leave(`room:${roomId}`);
        });
    }
    broadcastUserUpdated(userId, changes) {
        this.server.emit('user:updated', { userId, changes });
    }
    emitToRoom(roomId, event, payload) {
        this.server.to(`room:${roomId}`).emit(event, payload);
    }
};
exports.ChatGateway = ChatGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], ChatGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('message:send'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "onSend", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('message:delete'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "onDelete", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('message:read'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "onRead", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('typing:start'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ChatGateway.prototype, "onTypingStart", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('typing:stop'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ChatGateway.prototype, "onTypingStop", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('room:join'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ChatGateway.prototype, "onJoin", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('room:leave'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ChatGateway.prototype, "onLeave", null);
exports.ChatGateway = ChatGateway = ChatGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        namespace: '/ws',
        path: '/socket.io',
        cors: { origin: process.env.FRONTEND_URL || '*', credentials: true },
        transports: ['websocket', 'polling'],
    }),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        config_1.ConfigService,
        messages_service_1.MessagesService,
        rooms_service_1.RoomsService,
        redis_service_1.RedisService])
], ChatGateway);
//# sourceMappingURL=chat.gateway.js.map