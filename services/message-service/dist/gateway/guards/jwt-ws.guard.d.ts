import { CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
export declare class JwtAuthGuard implements CanActivate {
    private jwt;
    private cfg;
    constructor(jwt: JwtService, cfg: ConfigService);
    canActivate(ctx: ExecutionContext): Promise<boolean>;
}
