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
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthGuard } from '@nestjs/passport';
import {
  RegisterDto,
  LoginDto,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/auth.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly svc: AuthService) {}
  @Post('register') @Throttle({ default: { ttl: 60000, limit: 5 } }) register(
    @Body() dto: RegisterDto,
  ) {
    return this.svc.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @UseGuards(AuthGuard('local'))
  login(@Request() req: any) {
    return this.svc.login(req.user);
  }
  
  @Post('logout') 
  @HttpCode(HttpStatus.OK) 
  @UseGuards(AuthGuard('jwt')) 
  @ApiBearerAuth() 
  logout( @Request() req: any,) {
    return this.svc.logout(req.user.id);
  }

  @Post('refresh') 
  @HttpCode(HttpStatus.OK) 
  refresh(@Body() dto: RefreshTokenDto) {
    return this.svc.refreshTokens(dto.userId, dto.refreshToken);
  }

  @Get('verify-email') 
  verifyEmail(@Query('token') token: string) {
    return this.svc.verifyEmail(token);
  }
  
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60000, limit: 3 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.svc.forgotPassword(dto.email);
  }

  @Post('reset-password') 
  @HttpCode(HttpStatus.OK) 
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.svc.resetPassword(dto);
  }
  @Get('me') 
  @UseGuards(AuthGuard('jwt')) 
  @ApiBearerAuth() 
  getMe(@Request() req: any) {
    return req.user;
  }
}
