import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { UserRole } from '../users/schemas/user.schema';
import type { AuthenticatedUser } from './authenticated-request';

interface JwtPayload {
  sub: string;
  role: UserRole;
  typ?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) throw new Error('JWT_SECRET is required');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      // Verify the same issuer/audience the tokens are signed with
      // (defaults mirror JwtModule signOptions in auth.module.ts).
      issuer: configService.get<string>('JWT_ISSUER') || 'alcodist-academy',
      audience:
        configService.get<string>('JWT_AUDIENCE') || 'alcodist-academy-api',
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (payload.typ && payload.typ !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }
    return { userId: payload.sub, role: payload.role };
  }
}
