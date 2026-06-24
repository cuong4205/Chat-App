import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WsException,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { createAdapter } from '@socket.io/redis-adapter';
import { MessagesService } from '../messages/messages.service';
import { RoomsService } from '../rooms/rooms.service';
import { RedisService } from '../redis/redis.service';
import path from 'path';

interface AuthSocket extends Socket {
  data: {
    userId: string;
    email: string;
    username: string;
  };
}

@WebSocketGateway({
  namespace: '/ws',
  path: '/socket.io',
  cors: {
    origin: (_origin: string, callback: Function) => callback(null, true),
    credentials: true,
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(ChatGateway.name);
  private userSockets = new Map<string, Set<string>>();

  constructor(
    private jwt: JwtService,
    private cfg: ConfigService,
    private msgs: MessagesService,
    private rooms: RoomsService,
    private redis: RedisService,
  ) { }

  async afterInit(server: Server) {
    if (this.redis.isConnected()) {
      try {
        const pub = this.redis.client.duplicate();
        const sub = this.redis.client.duplicate();
        await Promise.all([pub.connect(), sub.connect()]);
        server.adapter(createAdapter(pub, sub));
        this.logger.log('Redis adapter attached');
      } catch (e: any) {
        this.logger.warn(`Redis adapter failed: ${e.message}`);
      }
    }
    this.logger.log('WS Gateway ready on /ws');
  }

  async handleConnection(client: AuthSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        (client.handshake.headers?.authorization as string)?.replace('Bearer ', '');
      if (!token) {
        client.disconnect();
        return;
      }
      const p = await this.jwt.verifyAsync(token, { secret: this.cfg.get<string>('JWT_SECRET') });
      client.data = { userId: p.sub, email: p.email, username: p.username };

      if (!this.userSockets.has(p.sub)) this.userSockets.set(p.sub, new Set());

      this.userSockets.get(p.sub)!.add(client.id);
      const rooms = await this.rooms.getRoomsForUser(p.sub);
      rooms.forEach((r: any) => client.join(`room:${r.id}`));
      this.server.emit('user:online', { userId: p.sub });
      this.logger.log(`Connected: ${p.username} (${client.id})`);
    } catch (e: any) {
      this.logger.warn(`WS auth: ${e.message}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthSocket) {
    const uid = client.data?.userId;
    if (!uid) return;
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

  @SubscribeMessage('message:send')
  async onSend(
    @ConnectedSocket() c: AuthSocket,
    @MessageBody() d: { roomId: string; content: string },
  ) {
    this.assertAuth(c);
    if (!d?.content?.trim() || d.content.length > 4000) throw new WsException('Invalid content');
    const msg = await this.msgs.send(d.roomId, c.data.userId, d.content);
    this.server.to(`room:${d.roomId}`).emit('message:new', msg);
    return { ok: true, messageId: msg.id };
  }

  @SubscribeMessage('message:delete')
  async onDelete(@ConnectedSocket() c: AuthSocket, @MessageBody() d: { messageId: string }) {
    this.assertAuth(c);
    const r = await this.msgs.delete(d.messageId, c.data.userId);
    this.server.to(`room:${r.roomId}`).emit('message:deleted', r);
    console.log(`delete`);
    return { ok: true };
  }

  @SubscribeMessage('message:read')
  async onRead(@ConnectedSocket() c: AuthSocket, @MessageBody() d: { roomId: string }) {
    this.assertAuth(c);
    await this.msgs.markRead(d.roomId, c.data.userId);
    c.to(`room:${d.roomId}`).emit('message:read', { roomId: d.roomId, userId: c.data.userId });
    return { ok: true };
  }

  @SubscribeMessage('typing:start')
  onTypingStart(@ConnectedSocket() c: AuthSocket, @MessageBody() d: { roomId: string }) {
    this.assertAuth(c);
    c.to(`room:${d.roomId}`).emit('typing:start', {
      roomId: d.roomId,
      userId: c.data.userId,
      username: c.data.username,
    });
  }

  @SubscribeMessage('typing:stop')
  onTypingStop(@ConnectedSocket() c: AuthSocket, @MessageBody() d: { roomId: string }) {
    this.assertAuth(c);
    c.to(`room:${d.roomId}`).emit('typing:stop', { roomId: d.roomId, userId: c.data.userId });
  }

  @SubscribeMessage('room:join')
  onJoin(@ConnectedSocket() c: AuthSocket, @MessageBody() d: { roomId: string }) {
    this.assertAuth(c);
    c.join(`room:${d.roomId}`);
    return { ok: true };
  }

  @SubscribeMessage('room:leave')
  onLeave(@ConnectedSocket() c: AuthSocket, @MessageBody() d: { roomId: string }) {
    this.assertAuth(c);
    c.leave(`room:${d.roomId}`);
    return { ok: true };
  }

  private assertAuth(c: AuthSocket) {
    if (!c.data?.userId) throw new WsException('Unauthorized');
  }

  disconnectUser(userId: string, reason: string) {
    const sockets = this.userSockets.get(userId);
    if (!sockets || sockets.size === 0) return;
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

  /** Make all active sockets for a user join a new room channel */
  joinUserToRoom(userId: string, roomId: string) {
    const sockets = this.userSockets.get(userId);
    if (!sockets) return;
    sockets.forEach(sid => {
      const socket = this.server.sockets.sockets.get(sid);
      if (socket) socket.join(`room:${roomId}`);
    });
  }

  /** Remove all active sockets for a user from a room channel */
  leaveUserFromRoom(userId: string, roomId: string) {
    const sockets = this.userSockets.get(userId);
    if (!sockets) return;
    sockets.forEach(sid => {
      const socket = this.server.sockets.sockets.get(sid);
      if (socket) socket.leave(`room:${roomId}`);
    });
  }

  /** Broadcast user profile/status changes to all connected clients */
  broadcastUserUpdated(userId: string, changes: Record<string, any>) {
    this.server.emit('user:updated', { userId, changes });
  }

  /** Emit to every socket in a room (called from Kafka consumer) */
  emitToRoom(roomId: string, event: string, payload: unknown) {
    this.server.to(`room:${roomId}`).emit(event, payload);
  }
}
