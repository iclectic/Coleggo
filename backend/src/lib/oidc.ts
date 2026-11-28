import { getRuntimeConfig, type OidcRuntimeConfig } from './runtimeConfig';

export interface OidcIdentity {
  subject: string;
  email: string;
  firstName: string;
}

export type OidcFetch = typeof fetch;

let oidcFetch: OidcFetch = fetch;

/** Test helper to inject a fake fetch implementation. */
export function __setOidcFetchForTests(next: OidcFetch) {
  oidcFetch = next;
}

export function __resetOidcFetchForTests() {
  oidcFetch = fetch;
}

function firstNameFromClaims(claims: Record<string, unknown>, email: string): string {
  const given = typeof claims.given_name === 'string' ? claims.given_name.trim() : '';
  if (given) return given;
  const name = typeof claims.name === 'string' ? claims.name.trim() : '';
  if (name) return name.split(/\s+/)[0] ?? 'Colleague';
  const local = email.split('@')[0] ?? 'Colleague';
  return local || 'Colleague';
}

async function exchangeViaHttp(
  code: string,
  oidc: OidcRuntimeConfig,
): Promise<OidcIdentity | null> {
  if (!oidc.tokenUrl || !oidc.clientId || !oidc.clientSecret) {
    return null;
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: oidc.clientId,
    client_secret: oidc.clientSecret,
  });
  if (oidc.redirectUri) {
    body.set('redirect_uri', oidc.redirectUri);
  }

  let tokenResponse: Response;
  try {
    tokenResponse = await oidcFetch(oidc.tokenUrl, {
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
  if (oidc.userInfoUrl) {
    try {
      const userInfoResponse = await oidcFetch(oidc.userInfoUrl, {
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
      : typeof tokenJson.sub === 'string'
        ? tokenJson.sub
        : null;
  if (!email || !subject) return null;

  return {
    subject: `oidc:${subject}`,
    email,
    firstName: firstNameFromClaims(claims, email),
  };
}

/**
 * OIDC authorization-code exchange.
 * Mock provider returns a fixed workplace identity for pilot builds.
 * Real provider POSTs to the token endpoint and reads userinfo (fail closed).
 */
export async function exchangeOidcCode(code: string): Promise<OidcIdentity | null> {
  const { oidc } = getRuntimeConfig();
  if (!oidc.enabled) return null;
  if (oidc.provider === 'mock') {
    if (oidc.mockCode && code !== oidc.mockCode) return null;
    return {
      subject: `mock-oidc:${code || oidc.mockCode}`,
      email: oidc.mockEmail,
      firstName: oidc.mockFirstName,
    };
  }
  return exchangeViaHttp(code, oidc);
}

export function oidcAuthorizeUrl(state: string): string | null {
  const { oidc } = getRuntimeConfig();
  if (!oidc.enabled) return null;
  if (oidc.provider === 'mock') {
    return `/auth/oidc/mock-authorize?state=${encodeURIComponent(state)}&code=${encodeURIComponent(oidc.mockCode)}`;
  }
  if (!oidc.authorizationUrl || !oidc.clientId) return null;
  const url = new URL(oidc.authorizationUrl);
  url.searchParams.set('client_id', oidc.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  if (oidc.redirectUri) url.searchParams.set('redirect_uri', oidc.redirectUri);
  return url.toString();
}

export function oidcExchangeReady(oidc = getRuntimeConfig().oidc): boolean {
  if (!oidc.enabled) return false;
  if (oidc.provider === 'mock') return true;
  return Boolean(oidc.tokenUrl && oidc.clientId && oidc.clientSecret && oidc.userInfoUrl);
}
