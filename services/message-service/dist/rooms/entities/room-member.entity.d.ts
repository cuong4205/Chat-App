import { Room } from './room.entity';
export declare class RoomMember {
    id: string;
    roomId: string;
    room: Room;
    userId: string;
    role: string;
    lastReadAt: Date;
    joinedAt: Date;
}
