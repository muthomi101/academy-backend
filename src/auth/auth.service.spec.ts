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
    resetPassword: jest.fn(),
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

  it('resets the password when verification succeeds', async () => {
    usersService.resetPassword.mockResolvedValue(true);

    await expect(
      service.resetPassword(
        'trainee@example.com',
        '+254723456101',
        'new-secure-password',
      ),
    ).resolves.toEqual({ message: 'Password reset successfully' });
    expect(usersService.resetPassword).toHaveBeenCalledWith(
      'trainee@example.com',
      '+254723456101',
      'new-secure-password',
    );
  });

  it('rejects generically when verification fails', async () => {
    usersService.resetPassword.mockResolvedValue(false);

    await expect(
      service.resetPassword(
        'trainee@example.com',
        '+254700000000',
        'new-secure-password',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('locks reset attempts after repeated failures', async () => {
    usersService.resetPassword.mockResolvedValue(false);
    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(
        service.resetPassword(
          'trainee@example.com',
          '+254700000000',
          'new-secure-password',
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    }

    usersService.resetPassword.mockResolvedValue(true);
    await expect(
      service.resetPassword(
        'trainee@example.com',
        '+254723456101',
        'new-secure-password',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(usersService.resetPassword).toHaveBeenCalledTimes(5);
  });

  it('caps successful resets per window', async () => {
    usersService.resetPassword.mockResolvedValue(true);
    for (let attempt = 0; attempt < 3; attempt++) {
      await expect(
        service.resetPassword(
          'trainee@example.com',
          '+254723456101',
          'new-secure-password',
        ),
      ).resolves.toEqual({ message: 'Password reset successfully' });
    }

    await expect(
      service.resetPassword(
        'trainee@example.com',
        '+254723456101',
        'new-secure-password',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(usersService.resetPassword).toHaveBeenCalledTimes(3);
  });

  it('returns a signed access token and role', () => {
    const user = { _id: 'user-1', role: 'trainee' } as unknown as User;

    expect(service.login(user)).toEqual({
      accessToken: 'signed-access-token',
      tokenType: 'Bearer',
      expiresIn: '1d',
      role: 'trainee',
    });
    expect(jwtService.sign).toHaveBeenCalledWith(
      expect.objectContaining({ tv: 0 }),
    );
  });
});
