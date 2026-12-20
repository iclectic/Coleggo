import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { DomainEventSubjectType, DomainEventType, recordEvent } from '../lib/audit';
import { hasActiveLegalHold } from '../lib/legalHold';
import { exchangeOidcCode, oidcAuthorizeUrl, oidcExchangeReady } from '../lib/oidc';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { getRuntimeConfig } from '../lib/runtimeConfig';
import {
  deliverWorkEmailVerificationCode,
  generateWorkEmailCode,
  hashWorkEmail,
  hashWorkEmailCode,
  workEmailVerifyMode,
} from '../lib/workEmailVerify';
import {
  exchangeSocialCode,
  isSocialProvider,
  listSocialProviders,
  socialAuthorizeUrl,
  socialProviderStatus,
} from '../lib/socialOauth';
import { homeAreaValidationError, normaliseHomeArea } from '../lib/homeAreaPolicy';
import { resumeMembershipsAfterVerification } from '../lib/resumeVerifiedMemberships';
import {
  WORKPLACE_VERIFICATION_REQUIRED_FOR_CREATE_MESSAGE,
  emailMatchesWorkplace,
  isVerificationCurrent,
  verificationExpiresAt,
} from '../lib/workplaceAccess';
import {
  issueRefreshToken,
  requireAuth,
  revokeAllRefreshTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken,
  type AuthRequest,
} from '../middleware/auth';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  initials: z.string().min(1).max(3),
  worksiteId: z.string().min(1),
  homeArea: z.string().min(1).max(60),
  corridor: z.string().min(1),
  postcodeDistrict: z.string().min(2).max(8).optional(),
  approxLatitude: z.number().min(-90).max(90).optional(),
  approxLongitude: z.number().min(-180).max(180).optional(),
  privacyRadiusMetres: z.number().int().min(100).max(5000).optional(),
  days: z.array(z.number().int().min(1).max(7)),
  arrivalMinutes: z.number().int(),
  departureMinutes: z.number().int(),
  role: z.enum(['driver', 'passenger', 'both']),
  availableSeats: z.number().int().default(0),
  vehicleSummary: z.string().optional(),
  vehicleColour: z.string().max(40).optional(),
  vehicleRegistration: z.string().regex(/^[A-Za-z0-9 ]{2,10}$/).optional(),
  invitationCode: z.string().min(4).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const migrateSchema = z.object({
  profile: z.object({
    firstName: z.string().min(1),
    initials: z.string().min(1).max(3),
    homeArea: z.string().min(1).max(60),
    corridor: z.string().min(1),
    days: z.array(z.number().int().min(1).max(7)),
    arrivalMinutes: z.number().int(),
    departureMinutes: z.number().int(),
    role: z.enum(['driver', 'passenger', 'both']),
    availableSeats: z.number().int().default(0),
    vehicleSummary: z.string().optional(),
    vehicleColour: z.string().max(40).optional(),
    vehicleRegistration: z.string().regex(/^[A-Za-z0-9 ]{2,10}$/).optional(),
  }).optional(),
  commute: z.object({
    days: z.array(z.number().int().min(1).max(7)),
    arrivalMinutes: z.number().int(),
    departureMinutes: z.number().int(),
  }).optional(),
  circles: z.array(z.object({
    name: z.string().min(1),
    shiftLabel: z.string().default('standardOffice'),
    days: z.array(z.number().int().min(1).max(7)),
    departureWindow: z.string().default('07:00-09:00'),
    seats: z.number().int().default(0),
  })).default([]),
});

/** Domain fragment only — never return a full email for audit payloads. */
function emailDomainFromBody(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const email = (body as { email?: unknown }).email;
  if (typeof email !== 'string' || !email.includes('@')) return null;
  return email.split('@')[1] || null;
}

/** Mark workplaceVerified when workplace SSO email matches the profile worksite allowlist. */
async function applyWorkplaceOidcVerification(
  userId: string,
  email: string,
): Promise<{ verified: boolean; expiresAt: Date | null }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: { include: { worksite: { include: { workplace: true } } } } },
  });
  if (!user?.profile) {
    return { verified: false, expiresAt: null };
  }
  const workplace = user.profile.worksite.workplace;
  const emailDomain = email.split('@')[1]?.toLowerCase() ?? null;
  if (!emailMatchesWorkplace(email, workplace)) {
    return { verified: false, expiresAt: null };
  }
  if (user.profile.workplaceVerified && user.profile.verifiedAt) {
    return {
      verified: true,
      expiresAt: verificationExpiresAt(
        user.profile.verifiedAt,
        workplace.verificationValidDays,
      ),
    };
  }
  const verifiedAt = new Date();
  await prisma.profile.update({
    where: { id: user.profile.id },
    data: { workplaceVerified: true, verifiedAt },
  });
  const expiresAt = verificationExpiresAt(
    verifiedAt,
    workplace.verificationValidDays,
  );
  await recordEvent({
    type: DomainEventType.workplace_verified,
    actorUserId: userId,
    subjectType: DomainEventSubjectType.user,
    subjectId: userId,
    payload: {
      workplaceId: workplace.id,
      worksiteId: user.profile.worksiteId,
      expiresAt: expiresAt.toISOString(),
      method: 'workplace_oidc',
      emailDomain,
    },
  });
  await resumeMembershipsAfterVerification({
    profileId: user.profile.id,
    userId,
    actorUserId: userId,
  });
  return { verified: true, expiresAt };
}

async function authPayload(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: { include: { worksite: { include: { workplace: true } } } },
      identities: true,
    },
  });
  if (!user) return null;
  const accessToken = signAccessToken(user.id);
  const refreshToken = await issueRefreshToken(user.id);
  return {
    token: accessToken,
    accessToken,
    refreshToken,
    expiresIn: 15 * 60,
    user: toUserDto(user),
  };
}

router.post('/register', async (req, res) => {
  const rate = checkRateLimit(`register:${req.ip ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many registration attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'register' },
    );
    return;
  }
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    await recordEvent({
      type: 'auth_register_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'register-miss',
      payload: {
        source: 'register',
        reason: 'invalid_format',
        emailDomain: emailDomainFromBody(req.body),
      },
    });
    res.status(400).json({ error: 'Invalid registration data', issues: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const homeAreaError = homeAreaValidationError(data.homeArea);
  if (homeAreaError) {
    res.status(400).json({ error: homeAreaError });
    return;
  }
  data.homeArea = normaliseHomeArea(data.homeArea);
  const emailDomain = data.email.split('@')[1] ?? null;
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    await recordEvent({
      type: 'auth_register_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'register-miss',
      payload: {
        source: 'register',
        reason: 'email_taken',
        emailDomain,
      },
    });
    res.status(409).json({ error: 'Email already registered' });
    return;
  }
  const worksite = await prisma.worksite.findUnique({
    where: { id: data.worksiteId },
    include: { workplace: true },
  });
  if (!worksite) {
    await recordEvent({
      type: 'auth_register_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'register-miss',
      payload: {
        source: 'register',
        reason: 'invalid_worksite',
        emailDomain,
      },
    });
    res.status(400).json({ error: 'Invalid worksite' });
    return;
  }
  if (data.invitationCode) {
    const inviteWorkplace = await prisma.workplace.findUnique({
      where: { invitationCode: data.invitationCode },
    });
    if (!inviteWorkplace || inviteWorkplace.id !== worksite.workplaceId) {
      await recordEvent({
        type: 'auth_register_failed',
        actorUserId: null,
        subjectType: 'user',
        subjectId: 'register-miss',
        payload: {
          source: 'register',
          reason: 'invite_mismatch',
          emailDomain,
        },
      });
      res.status(400).json({ error: 'Invitation code does not match the selected workplace' });
      return;
    }
  }
  if (!emailMatchesWorkplace(data.email, worksite.workplace) && !data.invitationCode) {
    // Allow registration with invitation even when personal email is used;
    // workplace verification still required before discovery trust.
  }
  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      profile: {
        create: {
          worksiteId: data.worksiteId,
          firstName: data.firstName,
          initials: data.initials,
          role: data.role,
          homeArea: data.homeArea,
          corridor: data.corridor,
          postcodeDistrict: data.postcodeDistrict,
          approxLatitude: data.approxLatitude,
          approxLongitude: data.approxLongitude,
          privacyRadiusMetres: data.privacyRadiusMetres ?? 500,
          days: data.days,
          arrivalMinutes: data.arrivalMinutes,
          departureMinutes: data.departureMinutes,
          availableSeats: data.availableSeats,
          vehicleSummary: data.vehicleSummary,
          vehicleColour: data.vehicleColour?.trim() || null,
          vehicleRegistration: data.vehicleRegistration?.trim().toUpperCase() || null,
        },
      },
    },
  });
  await recordEvent({
    type: 'auth_account_registered',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: { method: 'email_full_profile' },
  });
  const payload = await authPayload(user.id);
  res.status(201).json(payload);
});

router.post('/redeem-invite', async (req, res) => {
  const rate = checkRateLimit(`invite-resolve:${req.ip ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many invitation lookups. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'invite-resolve' },
    );
    return;
  }
  const schema = z.object({ invitationCode: z.string().min(4) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const attempted =
      typeof req.body?.invitationCode === 'string' ? req.body.invitationCode : '';
    await recordEvent({
      type: 'workplace_invitation_resolve_failed',
      actorUserId: null,
      subjectType: 'worksite',
      subjectId: 'invite-resolve-miss',
      payload: {
        source: 'auth_redeem',
        reason: 'invalid_format',
        // Length only — never store the attempted code.
        codeLength: attempted.length,
      },
    });
    res.status(400).json({ error: 'Invalid invitation code' });
    return;
  }
  const workplace = await prisma.workplace.findUnique({
    where: { invitationCode: parsed.data.invitationCode },
    include: { worksites: true },
  });
  if (!workplace) {
    await recordEvent({
      type: 'workplace_invitation_resolve_failed',
      actorUserId: null,
      subjectType: 'worksite',
      subjectId: 'invite-resolve-miss',
      payload: {
        source: 'auth_redeem',
        reason: 'not_found',
        // Length only — never store the attempted code.
        codeLength: parsed.data.invitationCode.length,
      },
    });
    res.status(404).json({ error: 'Invitation code not found' });
    return;
  }
  await recordEvent({
    type: 'workplace_invitation_resolved',
    actorUserId: null,
    subjectType: 'worksite',
    subjectId: workplace.worksites[0]?.id ?? workplace.id,
    payload: {
      workplaceId: workplace.id,
      source: 'auth_redeem',
      // Do not store the live invitation code in the audit trail.
      worksiteCount: workplace.worksites.length,
    },
  });
  res.json({
    workplace: {
      id: workplace.id,
      name: workplace.name,
      slug: workplace.slug,
      domain: workplace.domain,
      allowedDomains: [workplace.domain, ...workplace.allowedDomains],
      worksites: workplace.worksites.map((worksite) => ({
        id: worksite.id,
        name: worksite.name,
      })),
    },
  });
});

router.post('/login', async (req, res) => {
  const rate = checkRateLimit(`login:${req.ip ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many sign-in attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'login' },
    );
    return;
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    await recordEvent({
      type: 'auth_login_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'login-miss',
      payload: {
        reason: 'invalid_format',
        // Domain only when the email field looks parseable — never store password.
        emailDomain: emailDomainFromBody(req.body),
      },
    });
    res.status(400).json({ error: 'Invalid login data' });
    return;
  }
  const emailDomain = parsed.data.email.split('@')[1] ?? null;
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (!user?.passwordHash || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    await recordEvent({
      type: 'auth_login_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'login-miss',
      payload: {
        reason: 'invalid_credentials',
        emailDomain,
      },
    });
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  await recordEvent({
    type: 'auth_login_succeeded',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: {
      method: 'email_password',
      emailDomain,
    },
  });
  const payload = await authPayload(user.id);
  res.json(payload);
});

router.get('/oidc/status', async (req, res) => {
  const rate = checkRateLimit(`auth-status:${req.ip ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many auth status reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'auth-status' },
    );
    return;
  }
  const config = getRuntimeConfig();
  const exchangeReady = oidcExchangeReady(config.oidc);
  res.json({
    enabled: config.oidc.enabled,
    provider: config.oidc.provider,
    mock: config.oidc.provider === 'mock',
    exchangeReady,
    note:
      config.oidc.provider === 'mock'
        ? 'Mock workplace SSO for pilot builds. Set OIDC_PROVIDER=oidc with token and userinfo URLs for real exchange.'
        : exchangeReady
          ? 'Real OIDC token exchange is configured.'
          : 'OIDC provider selected but token/userinfo credentials are incomplete (fail closed).',
  });
});

router.get('/oidc/start', async (req, res) => {
  const rate = checkRateLimit(`oidc-start:${req.ip ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace SSO start attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'oidc-start' },
    );
    return;
  }
  const config = getRuntimeConfig();
  if (!config.oidc.enabled) {
    res.status(404).json({ error: 'OIDC is not enabled' });
    return;
  }
  const state = typeof req.query.state === 'string' ? req.query.state : 'coleggo';
  const authorizeUrl = oidcAuthorizeUrl(state);
  if (!authorizeUrl) {
    res.status(503).json({ error: 'OIDC authorize URL is not configured' });
    return;
  }
  res.json({
    authorizeUrl,
    provider: config.oidc.provider,
    state,
  });
});

router.post('/oidc/callback', async (req, res) => {
  const rate = checkRateLimit(`oidc-callback:${req.ip ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace SSO attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'oidc-callback' },
    );
    return;
  }
  const schema = z.object({
    code: z.string().min(1),
    worksiteId: z.string().min(1).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const attempted = typeof req.body?.code === 'string' ? req.body.code : '';
    await recordEvent({
      type: 'auth_oidc_callback_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'oidc-callback-miss',
      payload: {
        reason: 'invalid_format',
        // Length only — never store the OIDC code.
        codeLength: attempted.length,
      },
    });
    res.status(400).json({ error: 'Invalid OIDC callback' });
    return;
  }
  const identity = await exchangeOidcCode(parsed.data.code);
  if (!identity) {
    await recordEvent({
      type: 'auth_oidc_callback_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'oidc-callback-miss',
      payload: {
        reason: 'exchange_failed',
        // Length only — never store the OIDC code.
        codeLength: parsed.data.code.length,
      },
    });
    res.status(401).json({ error: 'OIDC code exchange failed' });
    return;
  }

  let user = await prisma.user.findFirst({
    where: {
      OR: [
        { oidcSubject: identity.subject },
        { email: identity.email },
      ],
    },
    include: { profile: true },
  });

  let created = false;
  if (!user) {
    const worksiteId = parsed.data.worksiteId
      ?? (await prisma.worksite.findFirst({ orderBy: { createdAt: 'asc' } }))?.id;
    if (!worksiteId) {
      await recordEvent({
        type: 'auth_oidc_callback_failed',
        actorUserId: null,
        subjectType: 'user',
        subjectId: 'oidc-callback-miss',
        payload: { reason: 'no_worksite' },
      });
      res.status(400).json({ error: 'No worksite available for OIDC registration' });
      return;
    }
    user = await prisma.user.create({
      data: {
        email: identity.email,
        oidcSubject: identity.subject,
        passwordHash: null,
        profile: {
          create: {
            worksiteId,
            firstName: identity.firstName,
            initials: identity.firstName.slice(0, 2).toUpperCase(),
            role: 'passenger',
            homeArea: 'Unspecified',
            corridor: 'Unspecified',
            days: [1, 2, 3, 4, 5],
            arrivalMinutes: 540,
            departureMinutes: 1020,
            availableSeats: 0,
          },
        },
      },
      include: { profile: true },
    });
    created = true;
    await recordEvent({
      type: 'auth_account_registered',
      actorUserId: user.id,
      subjectType: 'user',
      subjectId: user.id,
      payload: { method: 'oidc' },
    });
  } else if (!user.oidcSubject) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { oidcSubject: identity.subject },
      include: { profile: true },
    });
  }

  if (!created) {
    await recordEvent({
      type: 'auth_oidc_signed_in',
      actorUserId: user.id,
      subjectType: 'user',
      subjectId: user.id,
      payload: { method: 'oidc_callback' },
    });
  }

  // Workplace SSO proves mailbox/IdP identity for the worksite allowlist when domains match.
  await applyWorkplaceOidcVerification(user.id, identity.email);

  const payload = await authPayload(user.id);
  res.json(payload);
});

router.get('/oauth/status', async (req, res) => {
  const rate = checkRateLimit(`auth-status:${req.ip ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many auth status reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'auth-status' },
    );
    return;
  }
  const config = getRuntimeConfig();
  res.json({
    enabled: config.social.enabled,
    mode: config.social.mode,
    providers: listSocialProviders().map((provider) => socialProviderStatus(provider)),
  });
});

router.get('/oauth/:provider/status', async (req, res) => {
  const rate = checkRateLimit(`auth-status:${req.ip ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many auth status reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'auth-status' },
    );
    return;
  }
  const provider = String(req.params.provider ?? '');
  if (!isSocialProvider(provider)) {
    res.status(404).json({ error: 'Unknown social provider' });
    return;
  }
  res.json(socialProviderStatus(provider));
});

router.get('/oauth/:provider/start', async (req, res) => {
  const rate = checkRateLimit(`social-oauth-start:${req.ip ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many social sign-in start attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'social-oauth-start' },
    );
    return;
  }
  const provider = String(req.params.provider ?? '');
  if (!isSocialProvider(provider)) {
    res.status(404).json({ error: 'Unknown social provider' });
    return;
  }
  const config = getRuntimeConfig();
  if (!config.social.enabled) {
    res.status(404).json({ error: 'Social OAuth is not enabled' });
    return;
  }
  const status = socialProviderStatus(provider);
  if (!status.exchangeReady) {
    res.status(503).json({ error: `${status.label} sign-in is not ready` });
    return;
  }
  const state = typeof req.query.state === 'string' ? req.query.state : 'coleggo';
  const authorizeUrl = socialAuthorizeUrl(provider, state);
  if (!authorizeUrl) {
    res.status(503).json({ error: `${status.label} authorize URL is not configured` });
    return;
  }
  res.json({ authorizeUrl, provider, state, mock: status.mock });
});

router.post('/oauth/:provider/callback', async (req, res) => {
  const rate = checkRateLimit(`social-oauth:${req.ip ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many social sign-in attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'social-oauth' },
    );
    return;
  }
  const provider = String(req.params.provider ?? '');
  if (!isSocialProvider(provider)) {
    await recordEvent({
      type: 'auth_social_callback_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'social-callback-miss',
      payload: {
        reason: 'unknown_provider',
        provider,
      },
    });
    res.status(404).json({ error: 'Unknown social provider' });
    return;
  }
  const schema = z.object({
    code: z.string().min(1),
    worksiteId: z.string().min(1).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const attempted = typeof req.body?.code === 'string' ? req.body.code : '';
    await recordEvent({
      type: 'auth_social_callback_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'social-callback-miss',
      payload: {
        reason: 'invalid_format',
        provider,
        // Length only — never store the OAuth code.
        codeLength: attempted.length,
      },
    });
    res.status(400).json({ error: 'Invalid social OAuth callback' });
    return;
  }
  const identity = await exchangeSocialCode(provider, parsed.data.code);
  if (!identity) {
    await recordEvent({
      type: 'auth_social_callback_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'social-callback-miss',
      payload: {
        reason: 'exchange_failed',
        provider,
        // Length only — never store the OAuth code.
        codeLength: parsed.data.code.length,
      },
    });
    res.status(401).json({ error: 'Social OAuth code exchange failed' });
    return;
  }

  const existingIdentity = await prisma.authIdentity.findUnique({
    where: {
      provider_subject: {
        provider,
        subject: identity.subject,
      },
    },
    include: { user: { include: { profile: true } } },
  });
  if (existingIdentity) {
    await recordEvent({
      type: 'auth_social_signed_in',
      actorUserId: existingIdentity.userId,
      subjectType: 'user',
      subjectId: existingIdentity.userId,
      payload: { provider, method: 'social_callback' },
    });
    const payload = await authPayload(existingIdentity.userId);
    res.json(payload);
    return;
  }

  const emailOwner = await prisma.user.findUnique({
    where: { email: identity.email },
    include: { profile: true },
  });
  if (emailOwner) {
    res.status(409).json({
      error: 'An account already uses this email. Sign in with email and password, then link this provider.',
      needsLink: true,
      provider,
      email: identity.email,
    });
    return;
  }

  const worksiteId =
    parsed.data.worksiteId ??
    (await prisma.worksite.findFirst({ orderBy: { createdAt: 'asc' } }))?.id;
  if (!worksiteId) {
    res.status(400).json({ error: 'No worksite available for social registration' });
    return;
  }

  const user = await prisma.user.create({
    data: {
      email: identity.email,
      passwordHash: null,
      identities: {
        create: {
          provider,
          subject: identity.subject,
          emailAtLink: identity.email,
        },
      },
      profile: {
        create: {
          worksiteId,
          firstName: identity.firstName,
          initials: identity.firstName.slice(0, 2).toUpperCase(),
          role: 'passenger',
          homeArea: 'Unspecified',
          corridor: 'Unspecified',
          days: [1, 2, 3, 4, 5],
          arrivalMinutes: 540,
          departureMinutes: 1020,
          availableSeats: 0,
          workplaceVerified: false,
        },
      },
    },
  });

  await recordEvent({
    type: 'auth_social_registered',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: { provider },
  });

  const payload = await authPayload(user.id);
  res.status(201).json(payload);
});

router.post('/oauth/:provider/link', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`social-link:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many social link attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'social-link' },
    );
    return;
  }
  const provider = String(req.params.provider ?? '');
  if (!isSocialProvider(provider)) {
    await recordEvent({
      type: 'auth_social_link_failed',
      actorUserId: req.userId!,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'unknown_provider', provider },
    });
    res.status(404).json({ error: 'Unknown social provider' });
    return;
  }
  const schema = z.object({
    code: z.string().min(1).optional(),
    password: z.string().min(1).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    await recordEvent({
      type: 'auth_social_link_failed',
      actorUserId: req.userId!,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'invalid_format', provider },
    });
    res.status(400).json({ error: 'Invalid social link payload' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  // Prefer proof via live session + authorization code. Password proof is allowed
  // when the account already has a password and no code is supplied yet.
  if (!parsed.data.code) {
    if (!parsed.data.password || !user.passwordHash) {
      await recordEvent({
        type: 'auth_social_link_failed',
        actorUserId: user.id,
        subjectType: 'user',
        subjectId: user.id,
        payload: { reason: 'missing_proof', provider },
      });
      res.status(400).json({
        error: 'Provide a provider authorization code, or your password to prepare linking.',
      });
      return;
    }
    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) {
      await recordEvent({
        type: 'auth_social_link_failed',
        actorUserId: user.id,
        subjectType: 'user',
        subjectId: user.id,
        payload: { reason: 'invalid_password', provider },
      });
      res.status(401).json({ error: 'Invalid password' });
      return;
    }
    res.json({
      readyToLink: true,
      provider,
      note: 'Password confirmed. Complete provider authorize, then POST the code to finish linking.',
    });
    return;
  }

  const identity = await exchangeSocialCode(provider, parsed.data.code);
  if (!identity) {
    await recordEvent({
      type: 'auth_social_link_failed',
      actorUserId: user.id,
      subjectType: 'user',
      subjectId: user.id,
      payload: {
        reason: 'exchange_failed',
        provider,
        // Length only — never store the OAuth code.
        codeLength: parsed.data.code.length,
      },
    });
    res.status(401).json({ error: 'Social OAuth code exchange failed' });
    return;
  }

  const clash = await prisma.authIdentity.findUnique({
    where: {
      provider_subject: {
        provider,
        subject: identity.subject,
      },
    },
  });
  if (clash && clash.userId !== user.id) {
    await recordEvent({
      type: 'auth_social_link_failed',
      actorUserId: user.id,
      subjectType: 'user',
      subjectId: user.id,
      payload: { reason: 'already_linked_elsewhere', provider },
    });
    res.status(409).json({ error: 'That provider account is already linked elsewhere.' });
    return;
  }
  if (clash?.userId === user.id) {
    res.json({ linked: true, provider, alreadyLinked: true });
    return;
  }

  await prisma.authIdentity.create({
    data: {
      userId: user.id,
      provider,
      subject: identity.subject,
      emailAtLink: identity.email,
    },
  });
  await recordEvent({
    type: 'auth_social_linked',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: { provider },
  });
  res.json({ linked: true, provider });
});

router.get('/oauth/identities', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`auth-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many account reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'auth-read' },
    );
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { identities: { orderBy: { createdAt: 'asc' } } },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({
    hasPassword: Boolean(user.passwordHash),
    email: user.email,
    identities: user.identities.map((item) => ({
      id: item.id,
      provider: item.provider,
      emailAtLink: item.emailAtLink,
      createdAt: item.createdAt,
    })),
  });
});

router.post('/set-password', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`set-password:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many password updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'set-password' },
    );
    return;
  }
  const schema = z.object({
    password: z.string().min(8),
    currentPassword: z.string().min(1).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    await recordEvent({
      type: 'auth_password_failed',
      actorUserId: req.userId!,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'invalid_format' },
    });
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (user.passwordHash) {
    if (!parsed.data.currentPassword) {
      await recordEvent({
        type: 'auth_password_failed',
        actorUserId: user.id,
        subjectType: 'user',
        subjectId: user.id,
        payload: { reason: 'missing_current' },
      });
      res.status(400).json({ error: 'Enter your current password to change it.' });
      return;
    }
    const ok = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!ok) {
      await recordEvent({
        type: 'auth_password_failed',
        actorUserId: user.id,
        subjectType: 'user',
        subjectId: user.id,
        payload: { reason: 'invalid_current' },
      });
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });
  await recordEvent({
    type: user.passwordHash ? 'auth_password_changed' : 'auth_password_set',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: {},
  });
  res.json({
    hasPassword: true,
    created: !user.passwordHash,
  });
});

router.delete('/oauth/:provider/link', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`social-unlink:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many social unlink attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'social-unlink' },
    );
    return;
  }
  const provider = String(req.params.provider ?? '');
  if (!isSocialProvider(provider)) {
    await recordEvent({
      type: 'auth_social_unlink_failed',
      actorUserId: req.userId!,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'unknown_provider', provider },
    });
    res.status(404).json({ error: 'Unknown social provider' });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { identities: true },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const identity = user.identities.find((item) => item.provider === provider);
  if (!identity) {
    await recordEvent({
      type: 'auth_social_unlink_failed',
      actorUserId: user.id,
      subjectType: 'user',
      subjectId: user.id,
      payload: { reason: 'not_linked', provider },
    });
    res.status(404).json({ error: 'That provider is not linked to this account.' });
    return;
  }
  const remainingIdentities = user.identities.filter((item) => item.provider !== provider);
  const hasPassword = Boolean(user.passwordHash);
  if (!hasPassword && remainingIdentities.length === 0) {
    await recordEvent({
      type: 'auth_social_unlink_failed',
      actorUserId: user.id,
      subjectType: 'user',
      subjectId: user.id,
      payload: { reason: 'last_method', provider },
    });
    res.status(409).json({
      error:
        'Keep at least one sign-in method. Set a password or link another provider before unlinking this one.',
    });
    return;
  }
  await prisma.authIdentity.delete({ where: { id: identity.id } });
  await recordEvent({
    type: 'auth_social_unlinked',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: { provider },
  });
  res.json({ unlinked: true, provider });
});

const registerAccountSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  worksiteId: z.string().min(1),
  invitationCode: z.string().min(4).optional(),
});

/** Lightweight account create for the Flutter auth screen (profile completed later). */
router.post('/register-account', async (req, res) => {
  const rate = checkRateLimit(`register-account:${req.ip ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many registration attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'register-account' },
    );
    return;
  }
  const parsed = registerAccountSchema.safeParse(req.body);
  if (!parsed.success) {
    await recordEvent({
      type: 'auth_register_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'register-miss',
      payload: {
        source: 'register_account',
        reason: 'invalid_format',
        emailDomain: emailDomainFromBody(req.body),
      },
    });
    res.status(400).json({ error: 'Invalid account registration data' });
    return;
  }
  const data = parsed.data;
  const emailDomain = data.email.split('@')[1] ?? null;
  const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (existing) {
    await recordEvent({
      type: 'auth_register_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'register-miss',
      payload: {
        source: 'register_account',
        reason: 'email_taken',
        emailDomain,
      },
    });
    res.status(409).json({ error: 'Email already registered' });
    return;
  }
  const worksite = await prisma.worksite.findUnique({
    where: { id: data.worksiteId },
    include: { workplace: true },
  });
  if (!worksite) {
    await recordEvent({
      type: 'auth_register_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'register-miss',
      payload: {
        source: 'register_account',
        reason: 'invalid_worksite',
        emailDomain,
      },
    });
    res.status(400).json({ error: 'Invalid worksite' });
    return;
  }
  if (data.invitationCode) {
    const inviteWorkplace = await prisma.workplace.findUnique({
      where: { invitationCode: data.invitationCode },
    });
    if (!inviteWorkplace || inviteWorkplace.id !== worksite.workplaceId) {
      await recordEvent({
        type: 'auth_register_failed',
        actorUserId: null,
        subjectType: 'user',
        subjectId: 'register-miss',
        payload: {
          source: 'register_account',
          reason: 'invite_mismatch',
          emailDomain,
        },
      });
      res.status(400).json({ error: 'Invitation code does not match the selected workplace' });
      return;
    }
  }
  const passwordHash = await bcrypt.hash(data.password, 10);
  const firstName = data.firstName.trim();
  const user = await prisma.user.create({
    data: {
      email: data.email.toLowerCase(),
      passwordHash,
      profile: {
        create: {
          worksiteId: data.worksiteId,
          firstName,
          initials: firstName.slice(0, 2).toUpperCase(),
          role: 'passenger',
          homeArea: 'Unspecified',
          corridor: 'Unspecified',
          days: [1, 2, 3, 4, 5],
          arrivalMinutes: 540,
          departureMinutes: 1020,
          availableSeats: 0,
          workplaceVerified: false,
        },
      },
    },
  });
  await recordEvent({
    type: 'auth_account_registered',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: { method: 'email' },
  });
  const payload = await authPayload(user.id);
  res.status(201).json(payload);
});

router.post('/refresh', async (req, res) => {
  const rate = checkRateLimit(`refresh:${req.ip ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many token refresh attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'refresh' },
    );
    return;
  }
  const schema = z.object({ refreshToken: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const attempted =
      typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    await recordEvent({
      type: 'auth_token_refresh_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'refresh-miss',
      payload: {
        reason: 'invalid_format',
        // Length only — never store the refresh token.
        tokenLength: attempted.length,
      },
    });
    res.status(400).json({ error: 'Invalid refresh token' });
    return;
  }
  const rotated = await rotateRefreshToken(parsed.data.refreshToken);
  if (!rotated) {
    await recordEvent({
      type: 'auth_token_refresh_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'refresh-miss',
      payload: {
        reason: 'invalid_token',
        // Length only — never store the refresh token.
        tokenLength: parsed.data.refreshToken.length,
      },
    });
    res.status(401).json({ error: 'Invalid refresh token' });
    return;
  }
  await recordEvent({
    type: 'auth_token_refreshed',
    actorUserId: rotated.userId,
    subjectType: 'user',
    subjectId: rotated.userId,
    payload: { method: 'refresh_token' },
  });
  const accessToken = signAccessToken(rotated.userId);
  res.json({
    token: accessToken,
    accessToken,
    refreshToken: rotated.refreshToken,
    expiresIn: 15 * 60,
  });
});

router.post('/logout', async (req, res) => {
  const rate = checkRateLimit(`logout:${req.ip ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many sign-out attempts. Please wait a minute.',
      { actorUserId: null, keyPrefix: 'logout' },
    );
    return;
  }
  const schema = z.object({ refreshToken: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const attempted =
      typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    await recordEvent({
      type: 'auth_logout_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'logout-miss',
      payload: {
        reason: 'invalid_format',
        // Length only — never store the refresh token.
        tokenLength: attempted.length,
      },
    });
    res.status(400).json({ error: 'Invalid refresh token' });
    return;
  }
  const revoked = await revokeRefreshToken(parsed.data.refreshToken);
  if (!revoked) {
    await recordEvent({
      type: 'auth_logout_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'logout-miss',
      payload: {
        reason: 'invalid_token',
        // Length only — never store the refresh token.
        tokenLength: parsed.data.refreshToken.length,
      },
    });
    res.status(401).json({ error: 'Invalid refresh token' });
    return;
  }
  await recordEvent({
    type: 'auth_signed_out',
    actorUserId: revoked.userId,
    subjectType: 'user',
    subjectId: revoked.userId,
    payload: { method: 'refresh_token' },
  });
  res.json({ signedOut: true });
});

router.post('/logout-all', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`logout-all:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many sign-out-everywhere attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'logout-all' },
    );
    return;
  }
  if (!req.userId) {
    await recordEvent({
      type: 'auth_logout_failed',
      actorUserId: null,
      subjectType: 'user',
      subjectId: 'logout-all-miss',
      payload: { reason: 'unauthenticated', method: 'all_sessions' },
    });
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const revokedCount = await revokeAllRefreshTokens(req.userId);
  await recordEvent({
    type: 'auth_signed_out',
    actorUserId: req.userId,
    subjectType: 'user',
    subjectId: req.userId,
    payload: { method: 'all_sessions', revokedCount },
  });
  res.json({ signedOut: true, revokedCount });
});

router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`auth-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many account reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'auth-read' },
    );
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: {
      profile: { include: { worksite: { include: { workplace: true } } } },
      identities: true,
    },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: toUserDto(user) });
});

router.post('/verify-workplace/start', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(
    `verify-workplace-start:${req.userId ?? 'unknown'}`,
    5,
    60_000,
  );
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many verification code requests. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'verify-workplace-start' },
    );
    return;
  }
  const schema = z.object({ email: z.string().email() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    await recordEvent({
      type: DomainEventType.workplace_verify_failed,
      actorUserId: req.userId!,
      subjectType: DomainEventSubjectType.user,
      subjectId: req.userId!,
      payload: {
        reason: 'invalid_format',
        emailDomain: emailDomainFromBody(req.body),
      },
    });
    res.status(400).json({ error: 'Invalid email' });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { profile: { include: { worksite: { include: { workplace: true } } } } },
  });
  if (!user?.profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const workplace = user.profile.worksite.workplace;
  const email = parsed.data.email.trim().toLowerCase();
  const emailDomain = email.split('@')[1] ?? null;
  if (!emailMatchesWorkplace(email, workplace)) {
    await recordEvent({
      type: DomainEventType.workplace_verify_failed,
      actorUserId: req.userId,
      subjectType: DomainEventSubjectType.user,
      subjectId: user.id,
      payload: {
        reason: 'domain_mismatch',
        workplaceId: workplace.id,
        worksiteId: user.profile.worksiteId,
        emailDomain,
      },
    });
    res.status(400).json({
      error: 'Email domain does not match the selected workplace allowlist.',
      sent: false,
    });
    return;
  }

  const code = generateWorkEmailCode();
  const expiresAt = new Date(Date.now() + 15 * 60_000);
  await prisma.workplaceEmailChallenge.updateMany({
    where: { userId: user.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  await prisma.workplaceEmailChallenge.create({
    data: {
      userId: user.id,
      emailHash: hashWorkEmail(email),
      emailDomain: emailDomain ?? '',
      codeHash: hashWorkEmailCode(code, user.id),
      expiresAt,
    },
  });

  let delivery: { delivered: boolean; mockCode?: string };
  try {
    delivery = await deliverWorkEmailVerificationCode({
      to: email,
      code,
      workplaceName: workplace.name,
    });
  } catch {
    res.status(503).json({
      error:
        'Work-email delivery is unavailable. Keep the pilot on mock verification mode.',
      sent: false,
    });
    return;
  }

  await recordEvent({
    type: DomainEventType.workplace_verify_code_sent,
    actorUserId: req.userId,
    subjectType: DomainEventSubjectType.user,
    subjectId: user.id,
    payload: {
      workplaceId: workplace.id,
      worksiteId: user.profile.worksiteId,
      emailDomain,
      mode: workEmailVerifyMode(),
      expiresAt: expiresAt.toISOString(),
    },
  });

  res.json({
    sent: true,
    expiresAt,
    mode: workEmailVerifyMode(),
    ...(delivery.mockCode ? { mockCode: delivery.mockCode } : {}),
    message:
      'A six-digit code was issued for mailbox proof. This confirms access to a workplace email domain, not driving ability, insurance, criminal history or personal character.',
  });
});

router.post('/verify-workplace', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`verify-workplace:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace verification attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'verify-workplace' },
    );
    return;
  }
  const schema = z.object({
    email: z.string().email(),
    code: z.string().regex(/^\d{6}$/),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    await recordEvent({
      type: DomainEventType.workplace_verify_failed,
      actorUserId: req.userId!,
      subjectType: DomainEventSubjectType.user,
      subjectId: req.userId!,
      payload: {
        reason: 'invalid_format',
        emailDomain: emailDomainFromBody(req.body),
      },
    });
    res.status(400).json({ error: 'Invalid email or verification code' });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { profile: { include: { worksite: { include: { workplace: true } } } } },
  });
  if (!user?.profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const workplace = user.profile.worksite.workplace;
  const email = parsed.data.email.trim().toLowerCase();
  const emailDomain = email.split('@')[1] ?? null;
  if (!emailMatchesWorkplace(email, workplace)) {
    await recordEvent({
      type: DomainEventType.workplace_verify_failed,
      actorUserId: req.userId,
      subjectType: DomainEventSubjectType.user,
      subjectId: user.id,
      payload: {
        reason: 'domain_mismatch',
        workplaceId: workplace.id,
        worksiteId: user.profile.worksiteId,
        emailDomain,
      },
    });
    res.json({
      verified: false,
      expiresAt: null,
      message: 'Email domain does not match the selected workplace allowlist.',
    });
    return;
  }

  const challenge = await prisma.workplaceEmailChallenge.findFirst({
    where: {
      userId: user.id,
      emailHash: hashWorkEmail(email),
      consumedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });
  if (!challenge) {
    await recordEvent({
      type: DomainEventType.workplace_verify_failed,
      actorUserId: req.userId,
      subjectType: DomainEventSubjectType.user,
      subjectId: user.id,
      payload: {
        reason: 'no_challenge',
        workplaceId: workplace.id,
        worksiteId: user.profile.worksiteId,
        emailDomain,
      },
    });
    res.status(400).json({
      verified: false,
      error: 'Request a verification code before confirming.',
    });
    return;
  }
  if (challenge.expiresAt.getTime() <= Date.now()) {
    await prisma.workplaceEmailChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });
    await recordEvent({
      type: DomainEventType.workplace_verify_failed,
      actorUserId: req.userId,
      subjectType: DomainEventSubjectType.user,
      subjectId: user.id,
      payload: {
        reason: 'expired_code',
        workplaceId: workplace.id,
        worksiteId: user.profile.worksiteId,
        emailDomain,
      },
    });
    res.status(400).json({
      verified: false,
      error: 'That verification code has expired. Request a new one.',
    });
    return;
  }
  if (challenge.codeHash !== hashWorkEmailCode(parsed.data.code, user.id)) {
    await recordEvent({
      type: DomainEventType.workplace_verify_failed,
      actorUserId: req.userId,
      subjectType: DomainEventSubjectType.user,
      subjectId: user.id,
      payload: {
        reason: 'invalid_code',
        workplaceId: workplace.id,
        worksiteId: user.profile.worksiteId,
        emailDomain,
      },
    });
    res.json({
      verified: false,
      expiresAt: null,
      message: 'That verification code does not match.',
    });
    return;
  }

  const verifiedAt = new Date();
  await prisma.$transaction([
    prisma.workplaceEmailChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: verifiedAt },
    }),
    prisma.profile.update({
      where: { id: user.profile.id },
      data: { workplaceVerified: true, verifiedAt },
    }),
  ]);
  const expiresAt = verificationExpiresAt(verifiedAt, workplace.verificationValidDays);
  await recordEvent({
    type: DomainEventType.workplace_verified,
    actorUserId: req.userId,
    subjectType: DomainEventSubjectType.user,
    subjectId: user.id,
    payload: {
      workplaceId: workplace.id,
      worksiteId: user.profile.worksiteId,
      expiresAt: expiresAt.toISOString(),
      method: 'work_email_otp',
    },
  });
  const resumed = await resumeMembershipsAfterVerification({
    profileId: user.profile.id,
    userId: user.id,
    actorUserId: req.userId,
  });
  res.json({
    verified: true,
    expiresAt,
    membershipsResumed: resumed.resumed,
    message:
      'Workplace mailbox verified. This confirms access to a workplace email, not driving ability, insurance, criminal history or personal character. Verification renews periodically.',
  });
});

router.get('/preferences', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`auth-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many account reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'auth-read' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  res.json({
    quietHoursStart: profile.quietHoursStart,
    quietHoursEnd: profile.quietHoursEnd,
  });
});

router.patch('/preferences', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`preferences:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many preference updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'preferences' },
    );
    return;
  }
  const schema = z.object({
    quietHoursStart: z.number().int().min(0).max(1439).nullable().optional(),
    quietHoursEnd: z.number().int().min(0).max(1439).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    await recordEvent({
      type: 'preferences_failed',
      actorUserId: req.userId,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'invalid_format' },
    });
    res.status(400).json({ error: 'Invalid preferences' });
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    await recordEvent({
      type: 'preferences_failed',
      actorUserId: req.userId,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'profile_missing' },
    });
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const updated = await prisma.profile.update({
    where: { id: profile.id },
    data: {
      quietHoursStart:
        parsed.data.quietHoursStart === undefined
          ? profile.quietHoursStart
          : parsed.data.quietHoursStart,
      quietHoursEnd:
        parsed.data.quietHoursEnd === undefined
          ? profile.quietHoursEnd
          : parsed.data.quietHoursEnd,
    },
  });
  await recordEvent({
    type: 'preferences_updated',
    actorUserId: req.userId,
    subjectType: 'user',
    subjectId: req.userId!,
    payload: {
      quietHoursStart: updated.quietHoursStart,
      quietHoursEnd: updated.quietHoursEnd,
    },
  });
  res.json({
    quietHoursStart: updated.quietHoursStart,
    quietHoursEnd: updated.quietHoursEnd,
  });
});

router.get('/privacy-status', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`auth-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many account reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'auth-read' },
    );
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { profile: { include: { worksite: true } } },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const legalHoldActive = await hasActiveLegalHold({
    userId: user.id,
    workplaceId: user.profile?.worksite.workplaceId,
  });
  res.json({
    legalHoldActive,
    retention: {
      moderationReportsDays: 365,
      idempotencyKeysDays: 7,
      auditActorLinkageDays: 30,
      removedMessagesDays: 90,
    },
    note: legalHoldActive
      ? 'An active legal hold pauses account deletion and may skip retention purges.'
      : 'Retention jobs purge aged moderation, idempotency and removed-message records. Audit rows remain with actor linkage removed after the security-log window.',
  });
});

router.get('/export', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`account-export:${req.userId ?? 'unknown'}`, 5, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many account exports. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'account-export' },
    );
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: {
      profile: {
        include: {
          memberships: true,
          attendances: true,
          cancellations: true,
          worksite: { include: { workplace: true } },
        },
      },
      notifications: true,
      commuteRequests: true,
      messageReports: true,
    },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const events = await prisma.domainEvent.findMany({
    where: { actorUserId: user.id },
    orderBy: { createdAt: 'asc' },
    take: 500,
  });
  await recordEvent({
    type: 'account_exported',
    actorUserId: user.id,
    subjectType: 'user',
    subjectId: user.id,
    payload: { eventCount: events.length },
  });
  res.json({
    exportedAt: new Date().toISOString(),
    user: {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
      profile: user.profile
        ? {
            id: user.profile.id,
            firstName: user.profile.firstName,
            initials: user.profile.initials,
            role: user.profile.role,
            homeArea: user.profile.homeArea,
            corridor: user.profile.corridor,
            postcodeDistrict: user.profile.postcodeDistrict,
            approxLatitude: user.profile.approxLatitude,
            approxLongitude: user.profile.approxLongitude,
            privacyRadiusMetres: user.profile.privacyRadiusMetres,
            days: user.profile.days,
            arrivalMinutes: user.profile.arrivalMinutes,
            departureMinutes: user.profile.departureMinutes,
            availableSeats: user.profile.availableSeats,
            vehicleSummary: user.profile.vehicleSummary,
            vehicleColour: user.profile.vehicleColour,
            vehicleRegistration: user.profile.vehicleRegistration,
            workplaceVerified: user.profile.workplaceVerified,
            worksite: {
              id: user.profile.worksite.id,
              name: user.profile.worksite.name,
              workplaceName: user.profile.worksite.workplace.name,
            },
          }
        : null,
    },
    memberships: user.profile?.memberships ?? [],
    attendances: user.profile?.attendances ?? [],
    cancellations: user.profile?.cancellations ?? [],
    commuteRequests: user.commuteRequests,
    notifications: user.notifications,
    messageReports: user.messageReports,
    auditEvents: events,
  });
});

router.delete('/account', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`account-delete:${req.userId ?? 'unknown'}`, 5, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many account deletion attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'account-delete' },
    );
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: {
      profile: {
        include: {
          memberships: { select: { circleId: true } },
          worksite: true,
        },
      },
    },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const held = await hasActiveLegalHold({
    userId: user.id,
    workplaceId: user.profile?.worksite.workplaceId,
  });
  if (held) {
    await recordEvent({
      type: 'account_delete_blocked',
      actorUserId: user.id,
      subjectType: 'user',
      subjectId: user.id,
      payload: { reason: 'legal_hold' },
    });
    res.status(423).json({
      error: 'Account deletion is paused because of an active legal hold. Contact support.',
    });
    return;
  }
  const circleIds = user.profile?.memberships.map((membership) => membership.circleId) ?? [];
  await prisma.$transaction(async (transaction) => {
    await transaction.user.delete({ where: { id: user.id } });
    for (const circleId of circleIds) {
      const memberCount = await transaction.circleMembership.count({
        where: { circleId },
      });
      if (memberCount === 0) {
        await transaction.commuteCircle.delete({ where: { id: circleId } });
      }
    }
  });
  await recordEvent({
    type: 'account_deleted',
    actorUserId: null,
    subjectType: 'user',
    subjectId: user.id,
    payload: { emailDomain: user.email.split('@')[1] ?? null },
  });
  res.status(204).send();
});

router.post('/migrate', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`migrate:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many migration attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'migrate' },
    );
    return;
  }
  const parsed = migrateSchema.safeParse(req.body);
  if (!parsed.success) {
    await recordEvent({
      type: 'auth_migrate_failed',
      actorUserId: req.userId,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'invalid_format' },
    });
    res.status(400).json({ error: 'Invalid migration data', issues: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  if (data.profile?.homeArea) {
    const homeAreaError = homeAreaValidationError(data.profile.homeArea);
    if (homeAreaError) {
      res.status(400).json({ error: homeAreaError });
      return;
    }
    data.profile.homeArea = normaliseHomeArea(data.profile.homeArea);
  }
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { profile: { include: { worksite: { include: { workplace: true } } } } },
  });
  if (!user?.profile) {
    await recordEvent({
      type: 'auth_migrate_failed',
      actorUserId: req.userId,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'profile_missing' },
    });
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const profile = user.profile;
  if (
    data.circles.length > 0 &&
    !isVerificationCurrent(profile, profile.worksite.workplace)
  ) {
    await recordEvent({
      type: 'auth_migrate_failed',
      actorUserId: req.userId,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: { reason: 'workplace_verification_required' },
    });
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_CREATE_MESSAGE });
    return;
  }
  const role = data.profile?.role ?? profile.role;
  const days = data.profile?.days ?? data.commute?.days ?? profile.days;
  const arrivalMinutes = data.profile?.arrivalMinutes ?? data.commute?.arrivalMinutes ?? profile.arrivalMinutes;
  const departureMinutes = data.profile?.departureMinutes ?? data.commute?.departureMinutes ?? profile.departureMinutes;

  await prisma.profile.update({
    where: { id: profile.id },
    data: {
      firstName: data.profile?.firstName ?? profile.firstName,
      initials: data.profile?.initials ?? profile.initials,
      homeArea: data.profile?.homeArea ?? profile.homeArea,
      corridor: data.profile?.corridor ?? profile.corridor,
      days,
      arrivalMinutes,
      departureMinutes,
      role,
      availableSeats: data.profile?.availableSeats ?? profile.availableSeats,
      vehicleSummary: data.profile?.vehicleSummary ?? profile.vehicleSummary,
      vehicleColour: data.profile?.vehicleColour?.trim()
        ?? profile.vehicleColour,
      vehicleRegistration: data.profile?.vehicleRegistration?.trim().toUpperCase()
        ?? profile.vehicleRegistration,
    },
  });

  let circlesCreated = 0;
  let membershipsCreated = 0;

  for (const localCircle of data.circles) {
    const existing = await prisma.commuteCircle.findFirst({
      where: { worksiteId: profile.worksiteId, name: localCircle.name },
    });
    if (existing) continue;
    const circle = await prisma.commuteCircle.create({
      data: {
        worksiteId: profile.worksiteId,
        name: localCircle.name,
        shiftLabel: localCircle.shiftLabel,
        days: localCircle.days,
        departureWindow: localCircle.departureWindow,
        seats: localCircle.seats,
        state: 'active',
      },
    });
    circlesCreated += 1;
    await recordEvent({
      type: 'circle_created',
      actorUserId: req.userId,
      subjectType: 'circle',
      subjectId: circle.id,
      payload: {
        name: circle.name,
        worksiteId: circle.worksiteId,
        seats: circle.seats,
        via: 'migrate',
      },
    });
    const alreadyMember = await prisma.circleMembership.findUnique({
      where: { circleId_profileId: { circleId: circle.id, profileId: profile.id } },
    });
    if (!alreadyMember) {
      await prisma.circleMembership.create({
        data: {
          circleId: circle.id,
          profileId: profile.id,
          role: 'organiser',
        },
      });
      membershipsCreated += 1;
    }
  }

  const updated = await prisma.user.findUnique({
    where: { id: req.userId },
    include: { profile: { include: { worksite: { include: { workplace: true } } } } },
  });
  await recordEvent({
    type: 'auth_migrated',
    actorUserId: req.userId,
    subjectType: 'user',
    subjectId: req.userId!,
    payload: {
      circlesCreated,
      membershipsCreated,
      profileUpdated: Boolean(data.profile || data.commute),
    },
  });
  res.json({
    migrated: true,
    circlesCreated,
    membershipsCreated,
    user: toUserDto(updated!),
  });
});

function toUserDto(user: any) {
  const workplace = user.profile?.worksite?.workplace;
  const verificationCurrent = user.profile && workplace
    ? isVerificationCurrent(user.profile, workplace)
    : false;
  const expiresAt = user.profile?.verifiedAt && workplace
    ? verificationExpiresAt(user.profile.verifiedAt, workplace.verificationValidDays)
    : null;
  return {
    id: user.id,
    email: user.email,
    identities: (user.identities ?? []).map((item: { provider: string; emailAtLink: string | null }) => ({
      provider: item.provider,
      emailAtLink: item.emailAtLink,
    })),
    profile: user.profile
      ? {
          id: user.profile.id,
          firstName: user.profile.firstName,
          initials: user.profile.initials,
          role: user.profile.role,
          homeArea: user.profile.homeArea,
          corridor: user.profile.corridor,
          postcodeDistrict: user.profile.postcodeDistrict,
          approxLatitude: user.profile.approxLatitude,
          approxLongitude: user.profile.approxLongitude,
          privacyRadiusMetres: user.profile.privacyRadiusMetres,
          days: user.profile.days,
          arrivalMinutes: user.profile.arrivalMinutes,
          departureMinutes: user.profile.departureMinutes,
          availableSeats: user.profile.availableSeats,
          vehicleSummary: user.profile.vehicleSummary,
          vehicleColour: user.profile.vehicleColour,
          vehicleRegistration: user.profile.vehicleRegistration,
          workplaceVerified: user.profile.workplaceVerified ?? false,
          verificationCurrent,
          verifiedAt: user.profile.verifiedAt,
          verificationExpiresAt: expiresAt,
          quietHoursStart: user.profile.quietHoursStart,
          quietHoursEnd: user.profile.quietHoursEnd,
          worksite: {
            id: user.profile.worksite.id,
            name: user.profile.worksite.name,
            workplace: {
              id: user.profile.worksite.workplace.id,
              name: user.profile.worksite.workplace.name,
              domain: user.profile.worksite.workplace.domain,
              verificationValidDays: user.profile.worksite.workplace.verificationValidDays,
            },
          },
        }
      : null,
  };
}

export default router;
