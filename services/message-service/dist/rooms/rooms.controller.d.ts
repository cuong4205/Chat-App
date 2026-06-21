import { RoomsService } from './rooms.service';
export declare class RoomsController {
    private readonly svc;
    constructor(svc: RoomsService);
    getRooms(r: any): Promise<import("./entities/room.entity").Room[]>;
    getRoom(id: string, r: any): Promise<import("./entities/room.entity").Room>;
    getMembers(id: string, r: any): Promise<any[]>;
    createDirect(body: {
        targetUserId: string;
    }, r: any): Promise<import("./entities/room.entity").Room>;
    createGroup(body: {
        name: string;
        description?: string;
        memberIds: string[];
    }, r: any): Promise<import("./entities/room.entity").Room>;
    addMember(id: string, body: {
        userId: string;
    }, r: any): Promise<import("./entities/room-member.entity").RoomMember>;
    removeMember(id: string, uid: string, r: any): Promise<void>;
}
