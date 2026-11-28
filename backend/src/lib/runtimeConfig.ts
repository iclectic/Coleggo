const developmentJwtSecret = 'dev-secret-change-in-production';

export interface OidcRuntimeConfig {
  enabled: boolean;
  provider: 'mock' | 'oidc';
  mockCode: string;
  mockEmail: string;
  mockFirstName: string;
  clientId?: string;
  clientSecret?: string;
  authorizationUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
  redirectUri?: string;
}

export type PushProviderKind = 'mock' | 'fcm' | 'apns';

export interface RuntimeConfig {
  corsOrigin: string;
  jwtSecret: string;
  pushProvider: PushProviderKind;
  oidc: OidcRuntimeConfig;
}

export function getRuntimeConfig(environment = process.env): RuntimeConfig {
  const isProduction = environment.NODE_ENV === 'production';
  const jwtSecret = environment.JWT_SECRET ?? developmentJwtSecret;

  if (
    isProduction &&
    (jwtSecret === developmentJwtSecret || jwtSecret.length < 32)
  ) {
    throw new Error('JWT_SECRET must be a unique value of at least 32 characters in production.');
  }

  const corsOrigin = environment.CORS_ORIGIN ?? (isProduction ? '' : '*');
  if (isProduction && !corsOrigin) {
    throw new Error('CORS_ORIGIN must be configured in production.');
  }

  const oidcEnabled = (environment.OIDC_ENABLED ?? 'false').toLowerCase() === 'true';
  const oidcProvider = (environment.OIDC_PROVIDER ?? 'mock') === 'oidc' ? 'oidc' : 'mock';
  const pushRaw = (environment.PUSH_PROVIDER ?? 'mock').toLowerCase();
  const pushProvider: PushProviderKind =
    pushRaw === 'fcm' ? 'fcm' : pushRaw === 'apns' ? 'apns' : 'mock';

  return {
    corsOrigin,
    jwtSecret,
    pushProvider,
    oidc: {
      enabled: oidcEnabled,
      provider: oidcProvider,
      mockCode: environment.OIDC_MOCK_CODE ?? 'mock-coleggo-code',
      mockEmail: environment.OIDC_MOCK_EMAIL ?? 'sso.pilot@northstar.example',
      mockFirstName: environment.OIDC_MOCK_FIRST_NAME ?? 'Sam',
      clientId: environment.OIDC_CLIENT_ID,
      clientSecret: environment.OIDC_CLIENT_SECRET,
      authorizationUrl: environment.OIDC_AUTHORIZATION_URL,
      tokenUrl: environment.OIDC_TOKEN_URL,
      userInfoUrl: environment.OIDC_USERINFO_URL,
      redirectUri: environment.OIDC_REDIRECT_URI,
    },
  };
}
