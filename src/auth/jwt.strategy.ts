import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../users/users.service';
import type { AuthenticatedUser } from './authenticated-request';
import { requireJwtSecret } from './jwt-secret';

interface JwtPayload {
  sub: string;
  role: string;
  typ?: string;
  tv?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    const secret = requireJwtSecret(
      configService.get<string>('JWT_SECRET'),
      configService.get<string>('NODE_ENV'),
    );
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

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (payload.typ && payload.typ !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    // Re-check the account on every request (one indexed read) so a
    // deleted/deactivated user, a role change, or a password reset
    // (which bumps tokenVersion) revokes outstanding tokens at once
    // instead of at expiry. The DB role wins over the token claim.
    const user = await this.usersService.findById(payload.sub);
    if (
      !user ||
      !user.isActive ||
      (payload.tv ?? 0) !== (user.tokenVersion ?? 0)
    ) {
      throw new UnauthorizedException('Invalid token');
    }

    return { userId: payload.sub, role: user.role };
  }
}
