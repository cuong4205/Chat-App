import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from '../gateway/guards/jwt-ws.guard';

@ApiTags('messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly svc: MessagesService) {}
  @Post()
  send(@Body() b: { roomId: string; content: string }, @Request() req: any) {
    return this.svc.send(b.roomId, req.user.id, b.content);
  }

  @Get()
  history(
    @Query('roomId') r: string,
    @Query('page') p: string,
    @Query('limit') l: string,
    @Request() req: any,
  ) {
    return this.svc.getHistory(r, req.user.id, p ? +p : 1, l ? +l : 50);
  }

  @Get(':roomId/unread')
  unread(@Param('roomId') r: string, @Request() req: any) {
    return this.svc.getUnreadCount(r, req.user.id);
  }

  @Post(':roomId/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  read(@Param('roomId') r: string, @Request() req: any) {
    console.log(`Deleete`);
    return this.svc.markRead(r, req.user.id);
  }

  @Delete(':messageId')
  del(@Param('messageId') id: string, @Request() req: any) {
    return this.svc.delete(id, req.user.id);
  }
}
