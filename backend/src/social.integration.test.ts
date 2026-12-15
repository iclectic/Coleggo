import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();

describe('Pilot social OAuth', () => {
  const previous: Record<string, string | undefined> = {};
  let worksiteId = '';

  beforeAll(async () => {
    for (const key of [
      'SOCIAL_OAUTH_ENABLED',
      'SOCIAL_OAUTH_MODE',
      'SOCIAL_GOOGLE_MOCK_CODE',
      'SOCIAL_GOOGLE_MOCK_EMAIL',
    ]) {
      previous[key] = process.env[key];
    }
    process.env.SOCIAL_OAUTH_ENABLED = 'true';
    process.env.SOCIAL_OAUTH_MODE = 'mock';
    process.env.SOCIAL_GOOGLE_MOCK_CODE = 'google-pilot';
    resetRateLimits();

    await prisma.$transaction([
      prisma.clientTelemetryEvent.deleteMany(),
      prisma.incidentReport.deleteMany(),
      prisma.validationSession.deleteMany(),
      prisma.messageModerationReport.deleteMany(),
      prisma.message.deleteMany(),
      prisma.messageThread.deleteMany(),
      prisma.domainEvent.deleteMany(),
      prisma.legalHold.deleteMany(),
      prisma.devicePushToken.deleteMany(),
      prisma.idempotencyKey.deleteMany(),
      prisma.refreshToken.deleteMany(),
      prisma.cancellationRecord.deleteMany(),
      prisma.attendance.deleteMany(),
      prisma.journeyOccurrence.deleteMany(),
      prisma.circleMembership.deleteMany(),
      prisma.commuteRequest.deleteMany(),
      prisma.commuteCircle.deleteMany(),
      prisma.notification.deleteMany(),
      prisma.authIdentity.deleteMany(),
      prisma.profile.deleteMany(),
      prisma.user.deleteMany(),
      prisma.worksite.deleteMany(),
      prisma.workplace.deleteMany(),
    ]);

    const workplace = await prisma.workplace.create({
      data: {
        name: 'Social Pilot Co',
        slug: 'social-pilot',
        domain: 'socialpilot.example',
        invitationCode: 'SOCIAL-1',
        worksites: { create: { name: 'HQ' } },
      },
      include: { worksites: true },
    });
    worksiteId = workplace.worksites[0].id;
  });

  afterAll(async () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await prisma.$disconnect();
  });

  it('registers via mock Google without verifying workplace', async () => {
    const app = createApp();
    const status = await request(app).get('/auth/oauth/status');
    expect(status.status).toBe(200);
    expect(status.body.enabled).toBe(true);
    expect(status.body.providers.some((item: { provider: string }) => item.provider === 'google')).toBe(
      true,
    );

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app).get('/auth/oauth/status');
      expect(ok.status).toBe(200);
    }
    const authStatusLimited = await request(app).get('/auth/oauth/status');
    expect(authStatusLimited.status).toBe(429);
    expect(authStatusLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(authStatusLimited.headers['retry-after']).toBe(
      String(authStatusLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const start = await request(app).get('/auth/oauth/google/start');
    expect(start.status).toBe(200);
    expect(start.body.authorizeUrl).toContain('mock-authorize');

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app).get('/auth/oauth/google/start');
      expect([200, 429]).toContain(response.status);
    }
    const startLimited = await request(app).get('/auth/oauth/google/start');
    expect(startLimited.status).toBe(429);
    expect(startLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(startLimited.headers['retry-after']).toBe(String(startLimited.body.retryAfterSeconds));
    resetRateLimits();

    const created = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'google-pilot', worksiteId });
    expect(created.status).toBe(201);
    expect(created.body.accessToken).toBeTruthy();
    expect(created.body.user.profile.workplaceVerified).toBe(false);
    expect(created.body.user.identities[0].provider).toBe('google');

    const signedIn = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'google-pilot', worksiteId });
    expect(signedIn.status).toBe(200);
    expect(signedIn.body.accessToken).toBeTruthy();

    const signInEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_social_signed_in' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      signInEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { provider?: string; method?: string }).provider === 'google' &&
          (event.payload as { method?: string }).method === 'social_callback',
      ),
    ).toBe(true);
    expect(JSON.stringify(signInEvents.map((event) => event.payload))).not.toContain('google-pilot');

    resetRateLimits();
    const failed = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'not-a-mock-code', worksiteId });
    expect(failed.status).toBe(401);
    const failEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_social_callback_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      failEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string; provider?: string }).reason === 'exchange_failed' &&
          (event.payload as { provider?: string }).provider === 'google',
      ),
    ).toBe(true);
    expect(JSON.stringify(failEvents.map((event) => event.payload))).not.toContain('not-a-mock-code');

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post('/auth/oauth/google/callback')
        .send({ code: 'probe-code', worksiteId });
      expect([401, 429]).toContain(response.status);
    }
    const limited = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'probe-code', worksiteId });
    expect(limited.status).toBe(429);
    expect(limited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(limited.headers['retry-after']).toBe(
      String(limited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });

  it('requires password link when email already exists', async () => {
    const app = createApp();
    const email = 'linked.pilot@example.com';
    const password = 'Password123!';
    const registered = await request(app).post('/auth/register').send({
      email,
      password,
      firstName: 'Link',
      initials: 'LP',
      worksiteId,
      homeArea: 'Solihull',
      corridor: 'Solihull to city',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 540,
      departureMinutes: 1020,
      role: 'passenger',
    });
    expect(registered.status).toBe(201);

    process.env.SOCIAL_GOOGLE_MOCK_CODE = 'google-link';
    // Force mock email to collide with registered account.
    process.env.SOCIAL_GOOGLE_MOCK_EMAIL = email;

    const clash = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'google-link', worksiteId });
    expect(clash.status).toBe(409);
    expect(clash.body.needsLink).toBe(true);

    const login = await request(app).post('/auth/login').send({ email, password });
    expect(login.status).toBe(200);
    const token = login.body.accessToken as string;

    resetRateLimits();
    const badPassword = await request(app)
      .post('/auth/oauth/google/link')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'wrong-password' });
    expect(badPassword.status).toBe(401);
    const badCode = await request(app)
      .post('/auth/oauth/google/link')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'not-a-mock-code' });
    expect(badCode.status).toBe(401);
    const linkFailEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_social_link_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      linkFailEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string; provider?: string }).reason === 'invalid_password' &&
          (event.payload as { provider?: string }).provider === 'google',
      ),
    ).toBe(true);
    expect(
      linkFailEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string }).reason === 'exchange_failed',
      ),
    ).toBe(true);
    expect(JSON.stringify(linkFailEvents.map((event) => event.payload))).not.toContain(
      'wrong-password',
    );
    expect(JSON.stringify(linkFailEvents.map((event) => event.payload))).not.toContain(
      'not-a-mock-code',
    );
    resetRateLimits();

    const linked = await request(app)
      .post('/auth/oauth/google/link')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'google-link' });
    expect(linked.status).toBe(200);
    expect(linked.body.linked).toBe(true);

    const identities = await request(app)
      .get('/auth/oauth/identities')
      .set('Authorization', `Bearer ${token}`);
    expect(identities.status).toBe(200);
    expect(identities.body.identities.some((item: { provider: string }) => item.provider === 'google')).toBe(
      true,
    );

    const unlinked = await request(app)
      .delete('/auth/oauth/google/link')
      .set('Authorization', `Bearer ${token}`);
    expect(unlinked.status).toBe(200);
    expect(unlinked.body.unlinked).toBe(true);

    const afterUnlink = await request(app)
      .get('/auth/oauth/identities')
      .set('Authorization', `Bearer ${token}`);
    expect(afterUnlink.status).toBe(200);
    expect(
      afterUnlink.body.identities.some((item: { provider: string }) => item.provider === 'google'),
    ).toBe(false);
  });

  it('creates a lightweight email account without workplace verification', async () => {
    const app = createApp();
    const email = `bootstrap.${Date.now()}@example.com`;
    const created = await request(app).post('/auth/register-account').send({
      email,
      password: 'Password123!',
      firstName: 'Blake',
      worksiteId,
    });
    expect(created.status).toBe(201);
    expect(created.body.accessToken).toBeTruthy();
    expect(created.body.user.profile.workplaceVerified).toBe(false);
    expect(created.body.user.email).toBe(email);
  });

  it('refuses to unlink the last sign-in method', async () => {
    const app = createApp();
    process.env.SOCIAL_GOOGLE_MOCK_CODE = 'google-only';
    process.env.SOCIAL_GOOGLE_MOCK_EMAIL = `only.${Date.now()}@example.com`;

    const created = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'google-only', worksiteId });
    expect(created.status).toBe(201);
    const token = created.body.accessToken as string;

    const methods = await request(app)
      .get('/auth/oauth/identities')
      .set('Authorization', `Bearer ${token}`);
    expect(methods.status).toBe(200);
    expect(methods.body.hasPassword).toBe(false);

    const refused = await request(app)
      .delete('/auth/oauth/google/link')
      .set('Authorization', `Bearer ${token}`);
    expect(refused.status).toBe(409);
    expect(refused.body.error).toMatch(/at least one sign-in method/i);
    const unlinkFailEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_social_unlink_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      unlinkFailEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string; provider?: string }).reason === 'last_method' &&
          (event.payload as { provider?: string }).provider === 'google',
      ),
    ).toBe(true);
  });

  it('lets social-only accounts set a password then unlink', async () => {
    const app = createApp();
    process.env.SOCIAL_GOOGLE_MOCK_CODE = 'google-set-password';
    process.env.SOCIAL_GOOGLE_MOCK_EMAIL = `setpass.${Date.now()}@example.com`;

    const created = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'google-set-password', worksiteId });
    expect(created.status).toBe(201);
    const token = created.body.accessToken as string;

    const setPassword = await request(app)
      .post('/auth/set-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'Password123!' });
    expect(setPassword.status).toBe(200);
    expect(setPassword.body.hasPassword).toBe(true);
    expect(setPassword.body.created).toBe(true);

    resetRateLimits();
    const missingCurrent = await request(app)
      .post('/auth/set-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'Password456!' });
    expect(missingCurrent.status).toBe(400);
    const wrongCurrent = await request(app)
      .post('/auth/set-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'Password456!', currentPassword: 'wrong-password' });
    expect(wrongCurrent.status).toBe(401);
    const passwordFailEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_password_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      passwordFailEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string }).reason === 'missing_current',
      ),
    ).toBe(true);
    expect(
      passwordFailEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string }).reason === 'invalid_current',
      ),
    ).toBe(true);
    expect(JSON.stringify(passwordFailEvents.map((event) => event.payload))).not.toContain(
      'Password456!',
    );
    expect(JSON.stringify(passwordFailEvents.map((event) => event.payload))).not.toContain(
      'wrong-password',
    );
    resetRateLimits();

    const methods = await request(app)
      .get('/auth/oauth/identities')
      .set('Authorization', `Bearer ${token}`);
    expect(methods.body.hasPassword).toBe(true);

    const unlinked = await request(app)
      .delete('/auth/oauth/google/link')
      .set('Authorization', `Bearer ${token}`);
    expect(unlinked.status).toBe(200);
    expect(unlinked.body.unlinked).toBe(true);

    const login = await request(app).post('/auth/login').send({
      email: process.env.SOCIAL_GOOGLE_MOCK_EMAIL,
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
    expect(login.body.accessToken).toBeTruthy();

    const successEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_login_succeeded' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(successEvents.length).toBeGreaterThanOrEqual(1);
    expect(
      successEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { method?: string; emailDomain?: string }).method === 'email_password' &&
          (event.payload as { emailDomain?: string }).emailDomain === 'example.com',
      ),
    ).toBe(true);
    expect(JSON.stringify(successEvents.map((event) => event.payload))).not.toContain('Password123!');
    expect(JSON.stringify(successEvents.map((event) => event.payload))).not.toContain(
      process.env.SOCIAL_GOOGLE_MOCK_EMAIL,
    );

    resetRateLimits();
    const failed = await request(app).post('/auth/login').send({
      email: 'missing@example.com',
      password: 'wrong-password',
    });
    expect(failed.status).toBe(401);
    const failEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_login_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      failEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string; emailDomain?: string }).reason === 'invalid_credentials' &&
          (event.payload as { emailDomain?: string }).emailDomain === 'example.com',
      ),
    ).toBe(true);
    expect(JSON.stringify(failEvents.map((event) => event.payload))).not.toContain('wrong-password');
    expect(JSON.stringify(failEvents.map((event) => event.payload))).not.toContain(
      'missing@example.com',
    );

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app).post('/auth/login').send({
        email: 'probe@example.com',
        password: 'x',
      });
      expect([401, 429]).toContain(response.status);
    }
    const limited = await request(app).post('/auth/login').send({
      email: 'probe@example.com',
      password: 'x',
    });
    expect(limited.status).toBe(429);
    expect(limited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(limited.headers['retry-after']).toBe(
      String(limited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });
});
