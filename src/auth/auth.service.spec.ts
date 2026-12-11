import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import type { User } from '../users/schemas/user.schema';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  const usersService = {
    findByEmail: jest.fn(),
  };
  const jwtService = {
    sign: jest.fn().mockReturnValue('signed-access-token'),
  };
  const configService = {
    get: jest.fn().mockReturnValue('1d'),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  it('rejects inactive accounts', async () => {
    usersService.findByEmail.mockResolvedValue({
      isActive: false,
      password: 'hash',
    });

    await expect(
      service.validateUser('trainee@example.com', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects invalid passwords', async () => {
    usersService.findByEmail.mockResolvedValue({
      isActive: true,
      password: 'hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      service.validateUser('trainee@example.com', 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns a signed access token and role', () => {
    const user = { _id: 'user-1', role: 'trainee' } as unknown as User;

    expect(service.login(user)).toEqual({
      accessToken: 'signed-access-token',
      tokenType: 'Bearer',
      expiresIn: '1d',
      role: 'trainee',
    });
  });
});
