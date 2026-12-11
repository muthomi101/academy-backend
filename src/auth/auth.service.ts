import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { User } from '../users/schemas/user.schema';

// Valid bcrypt hash (12 rounds) compared against when the account does not
// exist, so unknown-email logins take the same time as wrong-password ones.
const DUMMY_PASSWORD_HASH =
  '$2b$12$gm7L.V4VfLZdfvcIbLSXD.MweOF7i34PZOxzLeNq7Djgh83Xe000a';

// Password-reset rate limits (in-memory, per email): lock an account
// after repeated verification failures, and cap successful resets per
// window. Locked/rate-limited attempts fail with the same generic error
// as wrong details, and do not extend the lockout.
const MAX_RESET_FAILURES = 5;
const RESET_LOCKOUT_MS = 15 * 60 * 1000;
const MAX_SUCCESSFUL_RESETS = 3;
const RESET_WINDOW_MS = 60 * 60 * 1000;

interface ResetAttemptState {
  failures: number;
  lockedUntil: number;
  resetTimestamps: number[];
}

@Injectable()
export class AuthService {
  private readonly resetAttempts = new Map<string, ResetAttemptState>();

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<User> {
    const user = await this.usersService.findByEmail(email);

    const isMatch = await bcrypt.compare(
      password,
      user?.password ?? DUMMY_PASSWORD_HASH,
    );
    if (!user || !user.isActive || !isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    user.lastLogin = new Date();
    await user.save();
    return user;
  }

  async resetPassword(email: string, phone: string, newPassword: string) {
    const key = email.trim().toLowerCase();
    const now = Date.now();
    const state = this.resetStateFor(key, now);

    if (state.lockedUntil > now) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (state.resetTimestamps.length >= MAX_SUCCESSFUL_RESETS) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const reset = await this.usersService.resetPassword(
      key,
      phone,
      newPassword,
    );

    if (!reset) {
      state.failures += 1;
      if (state.failures >= MAX_RESET_FAILURES) {
        state.lockedUntil = now + RESET_LOCKOUT_MS;
        state.failures = 0;
      }
      throw new UnauthorizedException('Invalid credentials');
    }

    state.failures = 0;
    state.lockedUntil = 0;
    state.resetTimestamps.push(now);
    return { message: 'Password reset successfully' };
  }

  private resetStateFor(key: string, now: number): ResetAttemptState {
    let state = this.resetAttempts.get(key);
    if (!state) {
      state = { failures: 0, lockedUntil: 0, resetTimestamps: [] };
      this.resetAttempts.set(key, state);
    }

    state.resetTimestamps = state.resetTimestamps.filter(
      (timestamp) => now - timestamp < RESET_WINDOW_MS,
    );
    if (state.lockedUntil && state.lockedUntil <= now) {
      state.lockedUntil = 0;
      state.failures = 0;
    }

    // Opportunistically drop fully-expired entries so the map cannot
    // grow without bound under distinct-email probing.
    if (this.resetAttempts.size > 1000) {
      for (const [entryKey, entry] of this.resetAttempts) {
        const fresh =
          entry.resetTimestamps.filter(
            (timestamp) => now - timestamp < RESET_WINDOW_MS,
          ).length > 0;
        if (entry.lockedUntil <= now && entry.failures === 0 && !fresh) {
          this.resetAttempts.delete(entryKey);
        }
      }
    }

    return state;
  }

  login(user: User) {
    const payload = { sub: user._id, role: user.role, typ: 'access' };

    return {
      accessToken: this.jwtService.sign(payload),
      tokenType: 'Bearer',
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '1d',
      role: user.role,
    };
  }
}
