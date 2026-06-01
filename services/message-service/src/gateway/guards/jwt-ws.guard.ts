import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwt: JwtService,
    private cfg: ConfigService,
  ) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = (req.headers?.authorization as string)?.replace('Bearer ', '');
    if (!token) throw new UnauthorizedException('Missing token');
    try {
      const p = await this.jwt.verifyAsync(token, { secret: this.cfg.get<string>('JWT_SECRET') });
      req['user'] = { id: p.sub, email: p.email, username: p.username };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
