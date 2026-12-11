const PLACEHOLDER_SECRETS = new Set([
  'change-me-to-a-long-random-secret',
  'replace-with-a-long-random-secret',
]);

/**
 * Fails fast on a missing, placeholder, or (in production) short JWT
 * secret, so a copy-pasted .env.example value can never sign tokens.
 */
export function requireJwtSecret(
  secret: string | undefined,
  environment?: string,
): string {
  const value = secret?.trim();
  if (!value) throw new Error('JWT_SECRET is required');
  if (PLACEHOLDER_SECRETS.has(value)) {
    throw new Error(
      'JWT_SECRET must not be the placeholder from .env.example; generate a long random secret',
    );
  }
  if (environment === 'production' && value.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production');
  }
  return value;
}
