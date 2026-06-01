import { Message } from '../../messages/entities/message.entity';
import { RoomMember } from './room-member.entity';
export declare class Room {
    id: string;
    name: string;
    type: string;
    description: string;
    createdById: string;
    avatarUrl: string;
    members: RoomMember[];
    messages: Message[];
    createdAt: Date;
    updatedAt: Date;
}
