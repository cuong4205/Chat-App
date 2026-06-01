export declare class CreateDirectRoomDto {
    targetUserId: string;
}
export declare class CreateGroupRoomDto {
    name: string;
    description?: string;
    memberIds: string[];
}
export declare class AddMemberDto {
    userId: string;
}
