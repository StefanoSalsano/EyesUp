import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

export type JwtPayload = { sub: number; email: string; role: string; iat: number; exp: number };

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_ACCESS_SECRET || 'dev-secret', // RS256 dopo
    });
  }

  async validate(payload: JwtPayload) {
    // payload → diventa req.user
    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}
