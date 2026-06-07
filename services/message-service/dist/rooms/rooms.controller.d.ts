import { RoomsService } from './rooms.service';
import { CreateDirectRoomDto, CreateGroupRoomDto, AddMemberDto } from './dto/room.dto';
export declare class RoomsController {
    private readonly svc;
    constructor(svc: RoomsService);
    getAllRooms(): Promise<import("./entities/room.entity").Room[]>;
    getRooms(r: any): Promise<import("./entities/room.entity").Room[]>;
    getRoom(id: string, r: any): Promise<import("./entities/room.entity").Room>;
    createDirect(dto: CreateDirectRoomDto, r: any): Promise<import("./entities/room.entity").Room>;
    createGroup(dto: CreateGroupRoomDto, r: any): Promise<import("./entities/room.entity").Room>;
    addMember(id: string, dto: AddMemberDto, r: any): Promise<import("./entities/room-member.entity").RoomMember>;
    removeMember(id: string, uid: string, r: any): Promise<void>;
}
