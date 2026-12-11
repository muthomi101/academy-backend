import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';
import { UsersService } from '../users/users.service';
import { UserRole } from '../users/schemas/user.schema';

const configWith = (secret: string | undefined) =>
  ({ get: jest.fn().mockReturnValue(secret) }) as unknown as ConfigService;

const usersServiceWith = (user: unknown) =>
  ({
    findById: jest.fn().mockResolvedValue(user),
  }) as unknown as UsersService;

const activeTrainee = {
  _id: 'user-1',
  role: UserRole.TRAINEE,
  isActive: true,
  tokenVersion: 0,
};

describe('JwtStrategy', () => {
  it('requires JWT_SECRET', () => {
    expect(
      () => new JwtStrategy(configWith(undefined), usersServiceWith(null)),
    ).toThrow('JWT_SECRET is required');
  });

  it('rejects non-access token types', async () => {
    const strategy = new JwtStrategy(
      configWith('test-secret'),
      usersServiceWith(activeTrainee),
    );

    await expect(
      strategy.validate({
        sub: 'user-1',
        role: UserRole.TRAINEE,
        typ: 'refresh',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('maps the token payload to the authenticated user using the DB role', async () => {
    const strategy = new JwtStrategy(
      configWith('test-secret'),
      usersServiceWith({ ...activeTrainee, role: UserRole.TRAINER }),
    );

    await expect(
      strategy.validate({ sub: 'user-1', role: UserRole.TRAINEE }),
    ).resolves.toEqual({ userId: 'user-1', role: UserRole.TRAINER });
  });

  it('rejects tokens for deleted or inactive users', async () => {
    for (const user of [null, { ...activeTrainee, isActive: false }]) {
      const strategy = new JwtStrategy(
        configWith('test-secret'),
        usersServiceWith(user),
      );

      await expect(
        strategy.validate({ sub: 'user-1', role: UserRole.TRAINEE }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    }
  });

  it('rejects tokens issued before a password reset (stale tokenVersion)', async () => {
    const strategy = new JwtStrategy(
      configWith('test-secret'),
      usersServiceWith({ ...activeTrainee, tokenVersion: 1 }),
    );

    await expect(
      strategy.validate({ sub: 'user-1', role: UserRole.TRAINEE, tv: 0 }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
