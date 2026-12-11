import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';
import { UserRole } from '../users/schemas/user.schema';

const configWith = (secret: string | undefined) =>
  ({ get: jest.fn().mockReturnValue(secret) }) as unknown as ConfigService;

describe('JwtStrategy', () => {
  it('requires JWT_SECRET', () => {
    expect(() => new JwtStrategy(configWith(undefined))).toThrow(
      'JWT_SECRET is required',
    );
  });

  it('maps the token payload to the authenticated user', () => {
    const strategy = new JwtStrategy(configWith('test-secret'));

    expect(
      strategy.validate({ sub: 'user-1', role: UserRole.TRAINEE }),
    ).toEqual({ userId: 'user-1', role: UserRole.TRAINEE });
  });
});
