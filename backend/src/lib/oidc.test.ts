import {
  __resetOidcFetchForTests,
  __setOidcFetchForTests,
  exchangeOidcCode,
  oidcAuthorizeUrl,
  oidcExchangeReady,
} from './oidc';

describe('OIDC exchange seam', () => {
  const previous: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of [
      'OIDC_ENABLED',
      'OIDC_PROVIDER',
      'OIDC_MOCK_CODE',
      'OIDC_CLIENT_ID',
      'OIDC_CLIENT_SECRET',
      'OIDC_AUTHORIZATION_URL',
      'OIDC_TOKEN_URL',
      'OIDC_USERINFO_URL',
      'OIDC_REDIRECT_URI',
    ]) {
      previous[key] = process.env[key];
      delete process.env[key];
    }
    __resetOidcFetchForTests();
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    __resetOidcFetchForTests();
  });

  it('returns mock identity when enabled', async () => {
    process.env.OIDC_ENABLED = 'true';
    process.env.OIDC_PROVIDER = 'mock';
    process.env.OIDC_MOCK_CODE = 'pilot-code';
    const identity = await exchangeOidcCode('pilot-code');
    expect(identity).toMatchObject({
      email: expect.stringContaining('@'),
      firstName: expect.any(String),
    });
    expect(identity?.subject).toContain('mock-oidc');
    expect(oidcExchangeReady()).toBe(true);
  });

  it('fails closed when real provider lacks credentials', async () => {
    process.env.OIDC_ENABLED = 'true';
    process.env.OIDC_PROVIDER = 'oidc';
    process.env.OIDC_CLIENT_ID = 'client';
    process.env.OIDC_AUTHORIZATION_URL = 'https://idp.example/authorize';
    expect(await exchangeOidcCode('any-code')).toBeNull();
    expect(oidcExchangeReady()).toBe(false);
    expect(oidcAuthorizeUrl('state-1')).toContain('client_id=client');
  });

  it('exchanges a code via token and userinfo endpoints', async () => {
    process.env.OIDC_ENABLED = 'true';
    process.env.OIDC_PROVIDER = 'oidc';
    process.env.OIDC_CLIENT_ID = 'client';
    process.env.OIDC_CLIENT_SECRET = 'secret';
    process.env.OIDC_AUTHORIZATION_URL = 'https://idp.example/authorize';
    process.env.OIDC_TOKEN_URL = 'https://idp.example/token';
    process.env.OIDC_USERINFO_URL = 'https://idp.example/userinfo';
    process.env.OIDC_REDIRECT_URI = 'https://app.example/callback';

    __setOidcFetchForTests(async (input, init) => {
      const url = String(input);
      if (url.includes('/token')) {
        expect(init?.method).toBe('POST');
        return new Response(JSON.stringify({ access_token: 'access-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/userinfo')) {
        return new Response(
          JSON.stringify({
            sub: 'idp-user-9',
            email: 'Sam.Pilot@AuditWorks.example',
            given_name: 'Sam',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('not found', { status: 404 });
    });

    const identity = await exchangeOidcCode('auth-code');
    expect(identity).toEqual({
      subject: 'oidc:idp-user-9',
      email: 'sam.pilot@auditworks.example',
      firstName: 'Sam',
    });
    expect(oidcExchangeReady()).toBe(true);
  });
});
