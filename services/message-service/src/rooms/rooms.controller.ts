import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../gateway/guards/jwt-ws.guard';
import { RoomsService } from './rooms.service';
import { CreateDirectRoomDto, CreateGroupRoomDto, AddMemberDto } from './dto/room.dto';
@ApiTags('rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly svc: RoomsService) {}

  @Get('all') getAllRooms() {
    return this.svc.getAllRoom();
  }

  @Get() getRooms(@Request() r: any) {
    return this.svc.getRoomsForUser(r.user.id);
  }

  @Get(':id') getRoom(@Param('id') id: string, @Request() r: any) {
    return this.svc.assertMember(id, r.user.id).then(() => this.svc.findByIdOrFail(id));
  }

  @Post('direct') createDirect(@Body() dto: CreateDirectRoomDto, @Request() r: any) {
    return this.svc.getOrCreateDirect(r.user.id, dto.targetUserId);
  }

  @Post('group') createGroup(@Body() dto: CreateGroupRoomDto, @Request() r: any) {
    return this.svc.createGroup(dto.name, dto.description, dto.memberIds, r.user.id);
  }

  @Post(':id/members') addMember(
    @Param('id') id: string,
    @Body() dto: AddMemberDto,
    @Request() r: any,
  ) {
    return this.svc.addMember(id, dto.userId, r.user.id);
  }
  @Delete(':id/members/:userId') removeMember(
    @Param('id') id: string,
    @Param('userId') uid: string,
    @Request() r: any,
  ) {
    return this.svc.removeMember(id, uid, r.user.id);
  }
}
