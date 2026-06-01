import { RoomsService } from '../rooms/rooms.service';
import { ChatGateway } from '../gateway/chat.gateway';
export declare class MessagesKafkaController {
    private readonly roomsService;
    private readonly gateway;
    private readonly logger;
    constructor(roomsService: RoomsService, gateway: ChatGateway);
    onUserUpdated(payload: {
        userId: string;
        changes: Record<string, any>;
        updatedAt: string;
    }): Promise<void>;
    onSessionRevoked(payload: {
        userId: string;
        reason: 'logout' | 'token_rotation' | 'admin';
        revokedAt: string;
    }): Promise<void>;
    onMemberJoined(payload: {
        roomId: string;
        userId: string;
        joinedAt: string;
    }): Promise<void>;
    onMemberLeft(payload: {
        roomId: string;
        userId: string;
        leftAt: string;
    }): Promise<void>;
    onMessageSent(payload: {
        messageId: string;
        roomId: string;
        senderId: string;
        content: string;
        createdAt: string;
    }): Promise<void>;
    onMessageDeleted(payload: {
        messageId: string;
        roomId: string;
        deletedBy: string;
        deletedAt: string;
    }): Promise<void>;
    onMessageRead(payload: {
        roomId: string;
        userId: string;
        readAt: string;
    }): Promise<void>;
    onRoomCreated(payload: {
        roomId: string;
        type: 'direct' | 'group';
        createdBy: string;
        memberIds: string[];
        createdAt: string;
    }): Promise<void>;
}
