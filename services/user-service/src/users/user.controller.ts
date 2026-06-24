import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  Query,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/user.dto';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private readonly svc: UsersService) { }

  @Get('find')
  async findByEmail(@Query('email') email: string) {
    const user = await this.svc.findByEmail(email);
    if (!user) throw new NotFoundException('No user with that email');
    return { ...user };
  }

  @Get('search')
  async search(@Query('q') query: string) {
    const users = await this.svc.search(query);
    return users.length === 0 ? null : users;
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.svc.findByIdOrFail(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.svc.update(id, dto);
  }
}

