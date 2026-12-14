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

export type SocialProviderId = 'google' | 'apple' | 'microsoft';

export interface SocialProviderRuntime {
  clientId?: string;
  clientSecret?: string;
  authorizationUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
  redirectUri?: string;
  scope: string;
}

export interface SocialOauthRuntimeConfig {
  enabled: boolean;
  mode: 'mock' | 'live';
  mockCodes: Record<SocialProviderId, string>;
  mockEmails: Record<SocialProviderId, string>;
  mockFirstNames: Record<SocialProviderId, string>;
  providers: Record<SocialProviderId, SocialProviderRuntime>;
}

export type PushProviderKind = 'mock' | 'fcm' | 'apns';

export interface RuntimeConfig {
  corsOrigin: string;
  jwtSecret: string;
  pushProvider: PushProviderKind;
  oidc: OidcRuntimeConfig;
  social: SocialOauthRuntimeConfig;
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

  const socialEnabled =
    (environment.SOCIAL_OAUTH_ENABLED ?? 'true').toLowerCase() === 'true';
  const socialMode =
    (environment.SOCIAL_OAUTH_MODE ?? 'mock').toLowerCase() === 'live'
      ? 'live'
      : 'mock';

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
    social: {
      enabled: socialEnabled,
      mode: socialMode,
      mockCodes: {
        google: environment.SOCIAL_GOOGLE_MOCK_CODE ?? 'mock-google-code',
        apple: environment.SOCIAL_APPLE_MOCK_CODE ?? 'mock-apple-code',
        microsoft: environment.SOCIAL_MICROSOFT_MOCK_CODE ?? 'mock-microsoft-code',
      },
      mockEmails: {
        google: environment.SOCIAL_GOOGLE_MOCK_EMAIL ?? 'google.pilot@example.com',
        apple: environment.SOCIAL_APPLE_MOCK_EMAIL ?? 'apple.pilot@example.com',
        microsoft:
          environment.SOCIAL_MICROSOFT_MOCK_EMAIL ?? 'microsoft.pilot@example.com',
      },
      mockFirstNames: {
        google: environment.SOCIAL_GOOGLE_MOCK_FIRST_NAME ?? 'Gita',
        apple: environment.SOCIAL_APPLE_MOCK_FIRST_NAME ?? 'Ava',
        microsoft: environment.SOCIAL_MICROSOFT_MOCK_FIRST_NAME ?? 'Morgan',
      },
      providers: {
        google: {
          clientId: environment.GOOGLE_CLIENT_ID,
          clientSecret: environment.GOOGLE_CLIENT_SECRET,
          authorizationUrl:
            environment.GOOGLE_AUTHORIZATION_URL ??
            'https://accounts.google.com/o/oauth2/v2/auth',
          tokenUrl:
            environment.GOOGLE_TOKEN_URL ?? 'https://oauth2.googleapis.com/token',
          userInfoUrl:
            environment.GOOGLE_USERINFO_URL ??
            'https://openidconnect.googleapis.com/v1/userinfo',
          redirectUri: environment.GOOGLE_REDIRECT_URI,
          scope: environment.GOOGLE_SCOPE ?? 'openid email profile',
        },
        apple: {
          clientId: environment.APPLE_CLIENT_ID,
          clientSecret: environment.APPLE_CLIENT_SECRET,
          authorizationUrl:
            environment.APPLE_AUTHORIZATION_URL ??
            'https://appleid.apple.com/auth/authorize',
          tokenUrl:
            environment.APPLE_TOKEN_URL ?? 'https://appleid.apple.com/auth/token',
          userInfoUrl: environment.APPLE_USERINFO_URL,
          redirectUri: environment.APPLE_REDIRECT_URI,
          scope: environment.APPLE_SCOPE ?? 'name email',
        },
        microsoft: {
          clientId: environment.MICROSOFT_CLIENT_ID,
          clientSecret: environment.MICROSOFT_CLIENT_SECRET,
          authorizationUrl:
            environment.MICROSOFT_AUTHORIZATION_URL ??
            'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
          tokenUrl:
            environment.MICROSOFT_TOKEN_URL ??
            'https://login.microsoftonline.com/common/oauth2/v2.0/token',
          userInfoUrl:
            environment.MICROSOFT_USERINFO_URL ??
            'https://graph.microsoft.com/oidc/userinfo',
          redirectUri: environment.MICROSOFT_REDIRECT_URI,
          scope: environment.MICROSOFT_SCOPE ?? 'openid email profile',
        },
      },
    },
  };
}
