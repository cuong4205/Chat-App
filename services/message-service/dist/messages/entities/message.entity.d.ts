import { Room } from '../../rooms/entities/room.entity';
export declare class Message {
    id: string;
    content: string;
    senderId: string;
    roomId: string;
    room: Room;
    isDeleted: boolean;
    deletedAt: Date;
    deletedBy: string;
    readBy: string[];
    createdAt: Date;
    updatedAt: Date;
}
