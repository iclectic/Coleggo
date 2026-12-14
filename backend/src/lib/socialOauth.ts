import { getRuntimeConfig, type SocialProviderId, type SocialProviderRuntime } from './runtimeConfig';

export interface SocialIdentity {
  provider: SocialProviderId;
  subject: string;
  email: string;
  firstName: string;
  emailVerified: boolean;
}

export type SocialFetch = typeof fetch;

let socialFetch: SocialFetch = fetch;

/** Test helper to inject a fake fetch implementation. */
export function __setSocialFetchForTests(next: SocialFetch) {
  socialFetch = next;
}

export function __resetSocialFetchForTests() {
  socialFetch = fetch;
}

const PROVIDERS: SocialProviderId[] = ['google', 'apple', 'microsoft'];

export function isSocialProvider(value: string): value is SocialProviderId {
  return PROVIDERS.includes(value as SocialProviderId);
}

export function listSocialProviders(): SocialProviderId[] {
  return [...PROVIDERS];
}

function firstNameFromClaims(claims: Record<string, unknown>, email: string): string {
  const given = typeof claims.given_name === 'string' ? claims.given_name.trim() : '';
  if (given) return given;
  const name = typeof claims.name === 'string' ? claims.name.trim() : '';
  if (name) return name.split(/\s+/)[0] ?? 'Colleague';
  const local = email.split('@')[0] ?? 'Colleague';
  return local || 'Colleague';
}

function mockIdentity(provider: SocialProviderId, code: string): SocialIdentity | null {
  const { social } = getRuntimeConfig();
  if (!social.enabled) return null;
  const expected = social.mockCodes[provider];
  if (expected && code !== expected) return null;
  return {
    provider,
    subject: `mock-${provider}:${code || expected}`,
    email: social.mockEmails[provider],
    firstName: social.mockFirstNames[provider],
    emailVerified: true,
  };
}

async function exchangeViaHttp(
  provider: SocialProviderId,
  code: string,
  config: SocialProviderRuntime,
): Promise<SocialIdentity | null> {
  if (!config.tokenUrl || !config.clientId || !config.clientSecret) {
    return null;
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });
  if (config.redirectUri) {
    body.set('redirect_uri', config.redirectUri);
  }

  let tokenResponse: Response;
  try {
    tokenResponse = await socialFetch(config.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  } catch {
    return null;
  }
  if (!tokenResponse.ok) return null;

  const tokenJson = (await tokenResponse.json()) as Record<string, unknown>;
  const accessToken = typeof tokenJson.access_token === 'string' ? tokenJson.access_token : null;
  if (!accessToken) return null;

  let claims: Record<string, unknown> = {};
  if (config.userInfoUrl) {
    try {
      const userInfoResponse = await socialFetch(config.userInfoUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (userInfoResponse.ok) {
        claims = (await userInfoResponse.json()) as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }

  const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : null;
  const subject =
    typeof claims.sub === 'string'
      ? claims.sub
      : typeof claims.id === 'string'
        ? claims.id
        : null;
  if (!email || !subject) return null;

  const emailVerified =
    claims.email_verified === true ||
    claims.email_verified === 'true' ||
    provider === 'apple';

  return {
    provider,
    subject: `${provider}:${subject}`,
    email,
    firstName: firstNameFromClaims(claims, email),
    emailVerified,
  };
}

export function socialProviderStatus(provider: SocialProviderId) {
  const { social } = getRuntimeConfig();
  const providerConfig = social.providers[provider];
  const mock = social.mode === 'mock';
  const exchangeReady = mock
    ? social.enabled
    : Boolean(
        social.enabled &&
          providerConfig.clientId &&
          providerConfig.clientSecret &&
          providerConfig.tokenUrl &&
          (provider === 'apple' || providerConfig.userInfoUrl),
      );
  return {
    provider,
    enabled: social.enabled,
    mock,
    exchangeReady,
    label: provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Microsoft',
    note: mock
      ? 'Mock consumer OAuth for pilot builds. Workplace verification stays a separate step.'
      : exchangeReady
        ? 'Live consumer OAuth credentials are configured.'
        : 'Live consumer OAuth is enabled but credentials are incomplete.',
  };
}

export function socialAuthorizeUrl(provider: SocialProviderId, state: string): string | null {
  const { social } = getRuntimeConfig();
  if (!social.enabled) return null;
  if (social.mode === 'mock') {
    const code = social.mockCodes[provider];
    return `/auth/oauth/${provider}/mock-authorize?state=${encodeURIComponent(state)}&code=${encodeURIComponent(code)}`;
  }
  const providerConfig = social.providers[provider];
  if (!providerConfig.authorizationUrl || !providerConfig.clientId) return null;
  const url = new URL(providerConfig.authorizationUrl);
  url.searchParams.set('client_id', providerConfig.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', providerConfig.scope);
  url.searchParams.set('state', state);
  if (providerConfig.redirectUri) {
    url.searchParams.set('redirect_uri', providerConfig.redirectUri);
  }
  return url.toString();
}

export async function exchangeSocialCode(
  provider: SocialProviderId,
  code: string,
): Promise<SocialIdentity | null> {
  const { social } = getRuntimeConfig();
  if (!social.enabled) return null;
  if (social.mode === 'mock') {
    return mockIdentity(provider, code);
  }
  return exchangeViaHttp(provider, code, social.providers[provider]);
}
