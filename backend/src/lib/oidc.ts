import { getRuntimeConfig } from './runtimeConfig';

export interface OidcIdentity {
  subject: string;
  email: string;
  firstName: string;
}

/**
 * Mockable OIDC exchange for pilot connectivity.
 * When OIDC_MOCK_CODE is presented (or any code while OIDC_PROVIDER=mock),
 * returns a fixed workplace identity for integration tests and staging demos.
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
  // Real IdP exchange is deferred; keep the seam without claiming production SSO.
  return null;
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
