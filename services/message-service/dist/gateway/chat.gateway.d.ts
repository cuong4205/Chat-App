import { OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MessagesService } from '../messages/messages.service';
import { RoomsService } from '../rooms/rooms.service';
import { RedisService } from '../redis/redis.service';
interface AuthSocket extends Socket {
    data: {
        userId: string;
        email: string;
        username: string;
    };
}
export declare class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private jwt;
    private cfg;
    private msgs;
    private rooms;
    private redis;
    server: Server;
    private readonly logger;
    private userSockets;
    constructor(jwt: JwtService, cfg: ConfigService, msgs: MessagesService, rooms: RoomsService, redis: RedisService);
    afterInit(server: Server): Promise<void>;
    handleConnection(client: AuthSocket): Promise<void>;
    handleDisconnect(client: AuthSocket): Promise<void>;
    onSend(c: AuthSocket, d: {
        roomId: string;
        content: string;
    }): Promise<{
        ok: boolean;
        messageId: string;
    }>;
    onDelete(c: AuthSocket, d: {
        messageId: string;
    }): Promise<{
        ok: boolean;
    }>;
    onRead(c: AuthSocket, d: {
        roomId: string;
    }): Promise<{
        ok: boolean;
    }>;
    onTypingStart(c: AuthSocket, d: {
        roomId: string;
    }): void;
    onTypingStop(c: AuthSocket, d: {
        roomId: string;
    }): void;
    onJoin(c: AuthSocket, d: {
        roomId: string;
    }): {
        ok: boolean;
    };
    onLeave(c: AuthSocket, d: {
        roomId: string;
    }): {
        ok: boolean;
    };
    private assertAuth;
    disconnectUser(userId: string, reason: string): void;
    joinUserToRoom(userId: string, roomId: string): void;
    leaveUserFromRoom(userId: string, roomId: string): void;
    broadcastUserUpdated(userId: string, changes: Record<string, any>): void;
    emitToRoom(roomId: string, event: string, payload: unknown): void;
}
export {};
