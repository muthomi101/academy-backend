import { isApiDocsEnabled, resolveApiPrefix } from './openapi.config';

// @scalar/nestjs-api-reference ships ESM only; Jest (CJS) cannot load it.
// The resolvers under test never call it, so a stub module suffices
// (same approach as test/app.e2e-spec.ts).
jest.mock('@scalar/nestjs-api-reference', () => ({
  apiReference: jest.fn(),
}));

describe('resolveApiPrefix', () => {
  it('defaults to "api" when API_PREFIX is unset or blank', () => {
    expect(resolveApiPrefix({})).toBe('api');
    expect(resolveApiPrefix({ API_PREFIX: '' })).toBe('api');
    expect(resolveApiPrefix({ API_PREFIX: '   ' })).toBe('api');
  });

  it('uses the configured prefix', () => {
    expect(resolveApiPrefix({ API_PREFIX: 'v1' })).toBe('v1');
  });

  it('strips leading and trailing slashes', () => {
    expect(resolveApiPrefix({ API_PREFIX: '/v1/' })).toBe('v1');
    expect(resolveApiPrefix({ API_PREFIX: '//api//' })).toBe('api');
  });
});

describe('isApiDocsEnabled', () => {
  it('is enabled by default outside production', () => {
    expect(isApiDocsEnabled({})).toBe(true);
    expect(isApiDocsEnabled({ NODE_ENV: 'development' })).toBe(true);
  });

  it('is disabled by default in production', () => {
    expect(isApiDocsEnabled({ NODE_ENV: 'production' })).toBe(false);
    expect(isApiDocsEnabled({ NODE_ENV: ' Production ' })).toBe(false);
  });

  it('honors explicit API_DOCS_ENABLED values', () => {
    expect(
      isApiDocsEnabled({ API_DOCS_ENABLED: 'true', NODE_ENV: 'production' }),
    ).toBe(true);
    expect(isApiDocsEnabled({ API_DOCS_ENABLED: '1' })).toBe(true);
    expect(isApiDocsEnabled({ API_DOCS_ENABLED: 'yes' })).toBe(true);
    expect(isApiDocsEnabled({ API_DOCS_ENABLED: 'false' })).toBe(false);
    expect(
      isApiDocsEnabled({ API_DOCS_ENABLED: '0', NODE_ENV: 'development' }),
    ).toBe(false);
  });

  it('falls back to NODE_ENV when the explicit flag is blank', () => {
    expect(
      isApiDocsEnabled({ API_DOCS_ENABLED: ' ', NODE_ENV: 'production' }),
    ).toBe(false);
    expect(isApiDocsEnabled({ API_DOCS_ENABLED: '' })).toBe(true);
  });
});
