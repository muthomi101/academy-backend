export type MongoProfile = 'local' | 'prod';

type MongoEnv = Record<string, string | undefined>;

/**
 * Resolves the MongoDB connection string for the active profile.
 *
 * Set MONGO_PROFILE=local or MONGO_PROFILE=prod (e.g. in .env) to switch
 * between MONGO_URI_LOCAL (Docker) and MONGO_URI_PROD (Atlas). When
 * MONGO_PROFILE is unset, falls back to the legacy MONGO_URI so existing
 * deployments and tests that set MONGO_URI directly keep working.
 */
export function resolveMongoUri(env: MongoEnv): string {
  const profile = env.MONGO_PROFILE?.trim().toLowerCase();

  if (profile === 'local') {
    const uri = env.MONGO_URI_LOCAL?.trim();
    if (!uri) {
      throw new Error('MONGO_URI_LOCAL is required when MONGO_PROFILE=local');
    }
    return uri;
  }

  if (profile === 'prod') {
    const uri = env.MONGO_URI_PROD?.trim();
    if (!uri) {
      throw new Error('MONGO_URI_PROD is required when MONGO_PROFILE=prod');
    }
    return uri;
  }

  if (profile) {
    throw new Error(
      `Unsupported MONGO_PROFILE "${profile}" (expected "local" or "prod")`,
    );
  }

  const uri = env.MONGO_URI?.trim();
  if (!uri) throw new Error('MONGO_URI is required');
  return uri;
}

/** Credential-free `host/db` description of a MongoDB URI, safe to log. */
export function describeMongoUri(uri: string): string {
  try {
    const url = new URL(uri);
    const database = url.pathname.replace(/^\//, '') || '(default)';
    return `${url.host}/${database}`;
  } catch {
    return '(configured MongoDB URI)';
  }
}
