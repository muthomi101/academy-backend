import { describeMongoUri, resolveMongoUri } from './mongo.config';

describe('resolveMongoUri', () => {
  const localUri = 'mongodb://127.0.0.1:27017/academy-backend';
  const prodUri = 'mongodb+srv://user:pass@cluster0.example.mongodb.net/db';

  it('selects the local URI when MONGO_PROFILE=local', () => {
    expect(
      resolveMongoUri({
        MONGO_PROFILE: 'local',
        MONGO_URI_LOCAL: localUri,
        MONGO_URI_PROD: prodUri,
        MONGO_URI: 'mongodb://legacy.example/db',
      }),
    ).toBe(localUri);
  });

  it('selects the prod URI when MONGO_PROFILE=prod', () => {
    expect(
      resolveMongoUri({
        MONGO_PROFILE: 'prod',
        MONGO_URI_LOCAL: localUri,
        MONGO_URI_PROD: prodUri,
      }),
    ).toBe(prodUri);
  });

  it('falls back to legacy MONGO_URI when MONGO_PROFILE is unset', () => {
    expect(resolveMongoUri({ MONGO_URI: localUri })).toBe(localUri);
  });

  it('throws when the selected profile URI is missing', () => {
    expect(() => resolveMongoUri({ MONGO_PROFILE: 'local' })).toThrow(
      'MONGO_URI_LOCAL is required',
    );
    expect(() => resolveMongoUri({ MONGO_PROFILE: 'prod' })).toThrow(
      'MONGO_URI_PROD is required',
    );
    expect(() => resolveMongoUri({})).toThrow('MONGO_URI is required');
  });

  it('throws on an unsupported profile', () => {
    expect(() =>
      resolveMongoUri({ MONGO_PROFILE: 'staging', MONGO_URI: localUri }),
    ).toThrow('Unsupported MONGO_PROFILE "staging"');
  });
});

describe('describeMongoUri', () => {
  it('redacts credentials, keeping host and database', () => {
    expect(
      describeMongoUri(
        'mongodb+srv://user:pass@cluster0.example.mongodb.net/academy-backend',
      ),
    ).toBe('cluster0.example.mongodb.net/academy-backend');
    expect(describeMongoUri('mongodb://127.0.0.1:27017/academy-backend')).toBe(
      '127.0.0.1:27017/academy-backend',
    );
  });
});
