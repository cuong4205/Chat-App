import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { RoomsService } from './rooms.service';
import { JwtAuthGuard } from '../gateway/guards/jwt-ws.guard';

@ApiTags('rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly svc: RoomsService) {}

  @Get()
  @ApiOperation({ summary: 'List all rooms for the authenticated user' })
  getRooms(@Request() r: any) {
    return this.svc.getRoomsForUser(r.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single room with member list' })
  async getRoom(@Param('id') id: string, @Request() r: any) {
    await this.svc.assertMember(id, r.user.id);
    return this.svc.findByIdOrFail(id);
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'Get enriched member list with user profiles' })
  getMembers(@Param('id') id: string, @Request() r: any) {
    return this.svc.getMembersEnriched(id, r.user.id);
  }

  @Post('direct')
  @ApiOperation({ summary: 'Open or retrieve an existing direct conversation' })
  createDirect(@Body() body: { targetUserId: string }, @Request() r: any) {
    return this.svc.getOrCreateDirect(r.user.id, body.targetUserId);
  }

  @Post('group')
  @ApiOperation({ summary: 'Create a group room' })
  createGroup(
    @Body() body: { name: string; description?: string; memberIds: string[] },
    @Request() r: any,
  ) {
    return this.svc.createGroup(body.name, body.description, body.memberIds, r.user.id);
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Add a member to a group room (admin only)' })
  addMember(@Param('id') id: string, @Body() body: { userId: string }, @Request() r: any) {
    return this.svc.addMember(id, body.userId, r.user.id);
  }

  @Delete(':id/members/:userId')
  @ApiOperation({ summary: 'Remove a member from a group room (admin or self)' })
  removeMember(@Param('id') id: string, @Param('userId') uid: string, @Request() r: any) {
    return this.svc.removeMember(id, uid, r.user.id);
  }
}
