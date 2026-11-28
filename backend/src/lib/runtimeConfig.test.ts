import { getRuntimeConfig } from './runtimeConfig';

describe('getRuntimeConfig', () => {
  it('uses development defaults outside production', () => {
    const config = getRuntimeConfig({ NODE_ENV: 'development' });
    expect(config.corsOrigin).toBe('*');
    expect(config.jwtSecret).toBe('dev-secret-change-in-production');
    expect(config.pushProvider).toBe('mock');
    expect(config.oidc.enabled).toBe(false);
    expect(config.oidc.provider).toBe('mock');
  });

  it('rejects the development JWT secret in production', () => {
    expect(() => getRuntimeConfig({ NODE_ENV: 'production' })).toThrow(
      'JWT_SECRET must be a unique value of at least 32 characters in production.',
    );
  });

  it('requires a CORS origin in production', () => {
    expect(() =>
      getRuntimeConfig({
        NODE_ENV: 'production',
        JWT_SECRET: 'a-secure-production-secret-with-32-chars',
      }),
    ).toThrow('CORS_ORIGIN must be configured in production.');
  });

  it('returns valid production settings', () => {
    expect(
      getRuntimeConfig({
        NODE_ENV: 'production',
        JWT_SECRET: 'a-secure-production-secret-with-32-chars',
        CORS_ORIGIN: 'https://staging.example.com',
      }),
    ).toMatchObject({
      corsOrigin: 'https://staging.example.com',
      jwtSecret: 'a-secure-production-secret-with-32-chars',
      pushProvider: 'mock',
    });
  });

  it('enables mock OIDC from environment flags', () => {
    const config = getRuntimeConfig({
      NODE_ENV: 'development',
      OIDC_ENABLED: 'true',
      OIDC_MOCK_CODE: 'pilot-code',
    });
    expect(config.oidc.enabled).toBe(true);
    expect(config.oidc.mockCode).toBe('pilot-code');
  });

  it('selects FCM or APNs push providers from environment', () => {
    expect(getRuntimeConfig({ NODE_ENV: 'development', PUSH_PROVIDER: 'fcm' }).pushProvider).toBe(
      'fcm',
    );
    expect(getRuntimeConfig({ NODE_ENV: 'development', PUSH_PROVIDER: 'apns' }).pushProvider).toBe(
      'apns',
    );
    expect(
      getRuntimeConfig({ NODE_ENV: 'development', PUSH_PROVIDER: 'unknown' }).pushProvider,
    ).toBe('mock');
  });
});
