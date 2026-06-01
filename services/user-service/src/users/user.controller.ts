import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Query,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';

@ApiTags('user')
@Controller('user')
export class UserController {
  constructor(private readonly svc: UsersService) {}

  @Get('find')
  async findByEmail(@Query('email') email: string) {
    const user = await this.svc.findByEmail(email);
    if(!user) throw new NotFoundException("No user with that email");
    console.log('Dữ liệu log được:', user);    
    return {...user};
  }

  @Get('search')
  async search(@Query('q') query: string) {
    const users = await this.svc.search(query);
    if (users.length === 0) {
      console.log('No users found for query: ', query);
      return null;
    }
    return users;
  }
}
