import { Injectable,UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt,Strategy } from 'passport-jwt';
import { Strategy as LocalStrat } from 'passport-local';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

export { JwtStrategy, LocalStrategy, JwtRefreshStrategy };

@Injectable()
class JwtStrategy extends PassportStrategy(Strategy,'jwt') {
  constructor(private cfg: ConfigService, private svc: AuthService) {
    super({
      jwtFromRequest:ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration:false,
      secretOrKey:cfg.get('JWT_SECRET')
    });
  }
  async validate(p:any) { 
    const u=await this.svc.validateJwtPayload(p); 
    if(!u) throw new UnauthorizedException(); 
    return u; 
  }
}

@Injectable()
class LocalStrategy extends PassportStrategy(LocalStrat,'local') {
  constructor(private svc: AuthService) { super({usernameField:'email'}); }
  async validate(email:string,password:string) { return this.svc.validateLocalUser(email,password); }

  
}

@Injectable()
class JwtRefreshStrategy extends PassportStrategy(Strategy,'jwt-refresh') {
  constructor(cfg: ConfigService) {
    super({ jwtFromRequest:ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration:false,
      secretOrKey:cfg.get('JWT_REFRESH_SECRET'),
      passReqToCallback:true});
  }
  async validate(req:any,p:any) { return {...p,refreshToken:req.get('Authorization')?.replace('Bearer ','').trim()}; }
}
