import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Inject,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ClientKafka } from '@nestjs/microservices';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { USER_SERVICE } from '../constant/user.sercive';
import { MSG_PATTERNS, KAFKA_TOPICS } from '../shared/events/kafka-topics';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RegisterDto, ResetPasswordDto } from './dto/auth.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    @Inject(USER_SERVICE) private readonly userClient: ClientKafka,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly kafka: KafkaProducerService,
  ) {}

  async onModuleInit() {
    Object.values(MSG_PATTERNS).forEach(p => this.userClient.subscribeToResponseOf(p));
    await this.userClient.connect();
    this.logger.log('Auth → user-service Kafka RPC ready');
  }

  async register(dto: RegisterDto) {
    const existing = await this.rpc<any>(MSG_PATTERNS.USER_FIND_BY_EMAIL, { email: dto.email });
    if (existing) throw new ConflictException('Email already registered');
    const hashedPassword = await bcrypt.hash(dto.password, 12);
    const verificationToken = uuidv4();
    const user = await this.rpc<any>(MSG_PATTERNS.USER_CREATE, {
      ...dto,
      password: hashedPassword,
      emailVerificationToken: verificationToken,
    });

    await this.kafka.emit(KAFKA_TOPICS.EMAIL_VERIFICATION, {
      email: user.email,
      username: user.username,
      token: verificationToken,
      verificationUrl: `${this.config.get('FRONTEND_URL', 'http://localhost')}/auth/verify-email?token=${verificationToken}`,
      timestamp: new Date().toISOString(),
    });

    await this.kafka.emit(KAFKA_TOPICS.USER_CREATED, {
      userId: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      createdAt: new Date().toISOString(),
    });

    const tokens = await this.generateTokens(user.id, user.email, user.username);
    await this.persistRefresh(user.id, tokens.refreshToken);
    return { user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
  }

  async validateLocalUser(email: string, password: string) {
    const user = await this.rpc<any>(MSG_PATTERNS.USER_FIND_BY_EMAIL, { email });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!(await bcrypt.compare(password, user.password)))
      throw new UnauthorizedException('Invalid credentials');
    return user;
  }

  async login(user: any) {
    const tokens = await this.generateTokens(user.id, user.email, user.username);
    await this.persistRefresh(user.id, tokens.refreshToken);
    await this.rpc(MSG_PATTERNS.USER_UPDATE_STATUS, { userId: user.id, status: 'online' });
    await this.kafka.emit(KAFKA_TOPICS.AUTH_SESSION_CREATED, {
      userId: user.id,
      sessionId: uuidv4(),
      createdAt: new Date().toISOString(),
    });
    return {
      user: this.sanitize(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async logout(userId: string) {
    await this.rpc(MSG_PATTERNS.USER_SET_REFRESH, { userId, hashedToken: null });
    await this.rpc(MSG_PATTERNS.USER_UPDATE_STATUS, { userId, status: 'offline' });
    await this.kafka.emit(KAFKA_TOPICS.AUTH_SESSION_REVOKED, {
      userId,
      reason: 'logout',
      revokedAt: new Date().toISOString(),
    });
    return { message: 'Logged out successfully' };
  }

  async refreshTokens(userId: string, incoming: string) {
    const user = await this.rpc<any>(MSG_PATTERNS.USER_FIND_BY_ID, { id: userId });
    if (!user?.refreshTokenHash) throw new UnauthorizedException('No active session');
    if (!(await bcrypt.compare(incoming, user.refreshTokenHash)))
      throw new UnauthorizedException('Invalid refresh token');
    const tokens = await this.generateTokens(user.id, user.email, user.username);
    await this.persistRefresh(user.id, tokens.refreshToken);
    return tokens;
  }

  async verifyEmail(token: string) {
    const user = await this.rpc<any>(MSG_PATTERNS.USER_VERIFY_EMAIL, { token });
    if (!user) throw new BadRequestException('Invalid verification token');
    return { message: 'Email verified successfully' };
  }

  async forgotPassword(email: string) {
    const user = await this.rpc<any>(MSG_PATTERNS.USER_FIND_BY_EMAIL, { email });
    if (!user) return { message: 'If that email exists, a reset link has been sent' };
    const token = uuidv4();
    const expiry = new Date(Date.now() + 3600000);
    await this.rpc(MSG_PATTERNS.USER_SET_RESET_TOKEN, {
      userId: user.id,
      token,
      expiry: expiry.toISOString(),
    });
    await this.kafka.emit(KAFKA_TOPICS.EMAIL_PASSWORD_RESET, {
      email: user.email,
      username: user.username,
      token,
      resetUrl: `${this.config.get('FRONTEND_URL', 'http://localhost')}/auth/reset-password?token=${token}`,
      timestamp: new Date().toISOString(),
    });
    return { message: 'If that email exists, a reset link has been sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const hashed = await bcrypt.hash(dto.newPassword, 12);
    const user = await this.rpc<any>(MSG_PATTERNS.USER_RESET_PASSWORD, {
      token: dto.token,
      hashedPassword: hashed,
    });
    if (!user) throw new BadRequestException('Invalid or expired reset token');
    await this.kafka.emit(KAFKA_TOPICS.AUTH_PASSWORD_CHANGED, {
      userId: user.id,
      changedAt: new Date().toISOString(),
    });
    return { message: 'Password reset successfully' };
  }

  async validateJwtPayload(payload: { sub: string; email: string }) {
    const user = await this.rpc<any>(MSG_PATTERNS.USER_FIND_BY_ID, { id: payload.sub });
    if (!user) throw new UnauthorizedException();
    return this.sanitize(user);
  }

  private async generateTokens(userId: string, email: string, username: string) {
    const payload = { sub: userId, email, username };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.get('JWT_SECRET'),
        expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
      }),
      this.jwt.signAsync(payload, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '30d'),
      }),
    ]);
    return { accessToken, refreshToken };
  }

  private async persistRefresh(userId: string, raw: string) {
    await this.rpc(MSG_PATTERNS.USER_SET_REFRESH, {
      userId,
      hashedToken: await bcrypt.hash(raw, 10),
    });
  }

  private async rpc<T>(pattern: string, payload: any): Promise<T> {
    return firstValueFrom(
      this.userClient.send<T>(pattern, payload).pipe(
        timeout(8000),
        catchError(e => throwError(() => new Error(`user-service RPC failed: ${e.message}`))),
      ),
    );
  }

  private sanitize(u: any) {
    const { password, refreshTokenHash, emailVerificationToken, passwordResetToken, ...safe } = u;
    return safe;
  }
}
