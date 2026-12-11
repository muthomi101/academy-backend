import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { JwtStrategy } from './jwt.strategy';
import { requireJwtSecret } from './jwt-secret';
import type { SignOptions } from 'jsonwebtoken';

@Module({
  imports: [
    UsersModule,
    // Rate-limit defaults (applied on the login route via ThrottlerGuard).
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 5 }]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = requireJwtSecret(
          config.get<string>('JWT_SECRET'),
          config.get<string>('NODE_ENV'),
        );

        return {
          secret,
          signOptions: {
            expiresIn: (config.get<string>('JWT_EXPIRES_IN') ||
              '1d') as NonNullable<SignOptions['expiresIn']>,
            issuer: config.get<string>('JWT_ISSUER') || 'alcodist-academy',
            audience:
              config.get<string>('JWT_AUDIENCE') || 'alcodist-academy-api',
          },
        };
      },
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [JwtModule],
})
export class AuthModule {}
