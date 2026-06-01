import { Strategy } from 'passport-jwt';
import { Strategy as LocalStrat } from 'passport-local';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';
export { JwtStrategy, LocalStrategy, JwtRefreshStrategy };
declare const JwtStrategy_base: new (...args: any[]) => Strategy;
declare class JwtStrategy extends JwtStrategy_base {
    private cfg;
    private svc;
    constructor(cfg: ConfigService, svc: AuthService);
    validate(p: any): Promise<any>;
}
declare const LocalStrategy_base: new (...args: any[]) => LocalStrat;
declare class LocalStrategy extends LocalStrategy_base {
    private svc;
    constructor(svc: AuthService);
    validate(email: string, password: string): Promise<any>;
}
declare const JwtRefreshStrategy_base: new (...args: any[]) => Strategy;
declare class JwtRefreshStrategy extends JwtRefreshStrategy_base {
    constructor(cfg: ConfigService);
    validate(req: any, p: any): Promise<any>;
}
