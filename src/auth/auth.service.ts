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

@Injectable()
export class AuthService {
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
