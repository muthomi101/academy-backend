import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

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

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(usersService as any, jwtService as any);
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
    const user = { _id: 'user-1', role: 'trainee' } as any;

    expect(service.login(user)).toEqual({
      accessToken: 'signed-access-token',
      role: 'trainee',
    });
  });
});
