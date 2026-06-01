import {
  IsString,
  IsUUID,
  IsArray,
  IsOptional,
  MinLength,
  MaxLength,
  ArrayMinSize,
} from 'class-validator';
export class CreateDirectRoomDto {
  @IsUUID() targetUserId: string;
}
export class CreateGroupRoomDto {
  @IsString() @MinLength(2) @MaxLength(100) name: string;
  @IsOptional() @IsString() description?: string;
  @IsArray() @IsUUID('4', { each: true }) @ArrayMinSize(1) memberIds: string[];
}
export class AddMemberDto {
  @IsUUID() userId: string;
}
