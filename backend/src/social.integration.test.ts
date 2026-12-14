import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();

describe('Pilot social OAuth', () => {
  const previous: Record<string, string | undefined> = {};
  let worksiteId = '';

  beforeAll(async () => {
    for (const key of ['SOCIAL_OAUTH_ENABLED', 'SOCIAL_OAUTH_MODE', 'SOCIAL_GOOGLE_MOCK_CODE']) {
      previous[key] = process.env[key];
    }
    process.env.SOCIAL_OAUTH_ENABLED = 'true';
    process.env.SOCIAL_OAUTH_MODE = 'mock';
    process.env.SOCIAL_GOOGLE_MOCK_CODE = 'google-pilot';
    resetRateLimits();

    await prisma.$transaction([
      prisma.authIdentity.deleteMany(),
      prisma.refreshToken.deleteMany(),
      prisma.domainEvent.deleteMany(),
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

    const start = await request(app).get('/auth/oauth/google/start');
    expect(start.status).toBe(200);
    expect(start.body.authorizeUrl).toContain('mock-authorize');

    const created = await request(app)
      .post('/auth/oauth/google/callback')
      .send({ code: 'google-pilot', worksiteId });
    expect(created.status).toBe(201);
    expect(created.body.accessToken).toBeTruthy();
    expect(created.body.user.profile.workplaceVerified).toBe(false);
    expect(created.body.user.identities[0].provider).toBe('google');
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
  });
});
