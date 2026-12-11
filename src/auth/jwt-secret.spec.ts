import { requireJwtSecret } from './jwt-secret';

describe('requireJwtSecret', () => {
  it('requires a secret', () => {
    expect(() => requireJwtSecret(undefined)).toThrow('JWT_SECRET is required');
    expect(() => requireJwtSecret('  ')).toThrow('JWT_SECRET is required');
  });

  it('rejects the .env.example placeholders in any environment', () => {
    expect(() => requireJwtSecret('replace-with-a-long-random-secret')).toThrow(
      'placeholder',
    );
    expect(() =>
      requireJwtSecret('change-me-to-a-long-random-secret', 'production'),
    ).toThrow('placeholder');
  });

  it('requires at least 32 characters in production only', () => {
    expect(() => requireJwtSecret('short-secret', 'production')).toThrow('32');
    expect(requireJwtSecret('short-secret', 'development')).toBe(
      'short-secret',
    );
    expect(requireJwtSecret('a'.repeat(32), 'production')).toBe('a'.repeat(32));
  });
});
