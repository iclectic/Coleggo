import {
  __resetSocialFetchForTests,
  exchangeSocialCode,
  socialAuthorizeUrl,
  socialProviderStatus,
} from './socialOauth';

describe('social OAuth seam', () => {
  const previous: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of [
      'SOCIAL_OAUTH_ENABLED',
      'SOCIAL_OAUTH_MODE',
      'SOCIAL_GOOGLE_MOCK_CODE',
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET',
      'GOOGLE_TOKEN_URL',
      'GOOGLE_USERINFO_URL',
    ]) {
      previous[key] = process.env[key];
      delete process.env[key];
    }
    __resetSocialFetchForTests();
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    __resetSocialFetchForTests();
  });

  it('returns mock Google identity when enabled', async () => {
    process.env.SOCIAL_OAUTH_ENABLED = 'true';
    process.env.SOCIAL_OAUTH_MODE = 'mock';
    process.env.SOCIAL_GOOGLE_MOCK_CODE = 'g-code';
    const identity = await exchangeSocialCode('google', 'g-code');
    expect(identity?.provider).toBe('google');
    expect(identity?.subject).toContain('mock-google');
    expect(identity?.email).toContain('@');
    expect(socialProviderStatus('google').exchangeReady).toBe(true);
    expect(socialAuthorizeUrl('google', 'state-1')).toContain('mock-authorize');
  });

  it('fails closed for live Google without credentials', async () => {
    process.env.SOCIAL_OAUTH_ENABLED = 'true';
    process.env.SOCIAL_OAUTH_MODE = 'live';
    process.env.GOOGLE_CLIENT_ID = 'client';
    expect(await exchangeSocialCode('google', 'any')).toBeNull();
    expect(socialProviderStatus('google').exchangeReady).toBe(false);
  });
});
