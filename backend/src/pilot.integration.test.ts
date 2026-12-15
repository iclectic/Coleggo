import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetPushDeliveryProvider, getPushDeliveryProvider } from './lib/pushDelivery';
import { resetRateLimits } from './lib/rateLimit';
import { resetRequestSamples } from './lib/requestMetrics';

const prisma = new PrismaClient();

describe('Pilot connectivity (SSO, push, journey notify)', () => {
  const previousOidc = process.env.OIDC_ENABLED;
  let worksiteId = '';
  let organiserToken = '';
  let passengerToken = '';
  let circleId = '';
  let journeyId = '';

  beforeAll(async () => {
    process.env.OIDC_ENABLED = 'true';
    process.env.OIDC_MOCK_CODE = 'pilot-code';
    process.env.OIDC_MOCK_EMAIL = 'sso.pilot@auditworks.example';
    process.env.OIDC_PROVIDER = 'mock';
    resetRateLimits();
    resetRequestSamples();
    resetPushDeliveryProvider();

    await prisma.$transaction([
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
      prisma.workplaceEmailChallenge.deleteMany(),
      prisma.profile.deleteMany(),
      prisma.user.deleteMany(),
      prisma.worksite.deleteMany(),
      prisma.workplace.deleteMany(),
    ]);

    const workplace = await prisma.workplace.create({
      data: {
        name: 'Pilot Works',
        slug: 'pilot-works',
        domain: 'auditworks.example',
        invitationCode: 'PILOT-SSO',
        worksites: { create: { name: 'Gatehouse' } },
      },
      include: { worksites: true },
    });
    worksiteId = workplace.worksites[0].id;
  });

  afterAll(async () => {
    if (previousOidc === undefined) delete process.env.OIDC_ENABLED;
    else process.env.OIDC_ENABLED = previousOidc;
    await prisma.$disconnect();
  });

  it('exchanges mock OIDC code for JWT session', async () => {
    const app = createApp();
    const status = await request(app).get('/auth/oidc/status');
    expect(status.status).toBe(200);
    expect(status.body.enabled).toBe(true);
    expect(status.body.mock).toBe(true);

    const start = await request(app).get('/auth/oidc/start');
    expect(start.status).toBe(200);
    expect(start.body.provider).toBe('mock');

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app).get('/auth/oidc/start');
      expect([200, 429]).toContain(response.status);
    }
    const startLimited = await request(app).get('/auth/oidc/start');
    expect(startLimited.status).toBe(429);
    expect(startLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(startLimited.headers['retry-after']).toBe(
      String(startLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const callback = await request(app)
      .post('/auth/oidc/callback')
      .send({ code: 'pilot-code', worksiteId });
    expect(callback.status).toBe(200);
    expect(callback.body.accessToken).toBeTruthy();
    expect(callback.body.user.email).toBe('sso.pilot@auditworks.example');
    expect(callback.body.user.profile.workplaceVerified).toBe(true);

    const oidcAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${callback.body.accessToken}`);
    expect(oidcAudit.status).toBe(200);
    expect(
      (oidcAudit.body.events as Array<{ type: string; payload?: { method?: string } }>).some(
        (event) =>
          event.type === 'auth_account_registered' && event.payload?.method === 'oidc',
      ),
    ).toBe(true);
    expect(
      (oidcAudit.body.events as Array<{ type: string; payload?: { method?: string } }>).some(
        (event) =>
          event.type === 'workplace_verified' &&
          event.payload?.method === 'workplace_oidc',
      ),
    ).toBe(true);

    const signedIn = await request(app)
      .post('/auth/oidc/callback')
      .send({ code: 'pilot-code', worksiteId });
    expect(signedIn.status).toBe(200);
    expect(signedIn.body.accessToken).toBeTruthy();
    expect(
      (await prisma.domainEvent.findMany({ where: { type: 'auth_oidc_signed_in' } })).some(
        (event) =>
          event.payload &&
          (event.payload as { method?: string }).method === 'oidc_callback',
      ),
    ).toBe(true);
    expect(
      JSON.stringify(
        (await prisma.domainEvent.findMany({ where: { type: 'auth_oidc_signed_in' } })).map(
          (event) => event.payload,
        ),
      ),
    ).not.toContain('pilot-code');

    resetRateLimits();
    const failed = await request(app)
      .post('/auth/oidc/callback')
      .send({ code: 'not-a-mock-code', worksiteId });
    expect(failed.status).toBe(401);
    const failEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_oidc_callback_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      failEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string }).reason === 'exchange_failed',
      ),
    ).toBe(true);
    expect(JSON.stringify(failEvents.map((event) => event.payload))).not.toContain('not-a-mock-code');

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post('/auth/oidc/callback')
        .send({ code: 'probe-code', worksiteId });
      expect([401, 429]).toContain(response.status);
    }
    const limited = await request(app)
      .post('/auth/oidc/callback')
      .send({ code: 'probe-code', worksiteId });
    expect(limited.status).toBe(429);
    expect(limited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(limited.headers['retry-after']).toBe(
      String(limited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });

  it('registers push devices and notifies peers on confirm/cancel', async () => {
    const app = createApp();
    const organiser = await request(app).post('/auth/register').send({
      email: 'ops@auditworks.example',
      password: 'Password123!',
      firstName: 'Owen',
      initials: 'OW',
      worksiteId,
      homeArea: 'Digbeth',
      corridor: 'Digbeth to gatehouse',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 3,
      invitationCode: 'PILOT-SSO',
    });
    expect(organiser.status).toBe(201);
    organiserToken = organiser.body.accessToken;

    const organiserStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ email: 'ops@auditworks.example' });
    expect(organiserStart.status).toBe(200);
    const organiserVerified = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        email: 'ops@auditworks.example',
        code: organiserStart.body.mockCode,
      });
    expect(organiserVerified.status).toBe(200);
    expect(organiserVerified.body.verified).toBe(true);

    const passenger = await request(app).post('/auth/register').send({
      email: 'pat@auditworks.example',
      password: 'Password123!',
      firstName: 'Pat',
      initials: 'PA',
      worksiteId,
      homeArea: 'Digbeth',
      corridor: 'Digbeth to gatehouse',
      days: [1, 3, 5],
      arrivalMinutes: 520,
      departureMinutes: 1040,
      role: 'passenger',
      availableSeats: 0,
      invitationCode: 'PILOT-SSO',
    });
    expect(passenger.status).toBe(201);
    passengerToken = passenger.body.accessToken;

    const startVerify = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ email: 'pat@auditworks.example' });
    expect(startVerify.status).toBe(200);
    expect(startVerify.body.mockCode).toMatch(/^\d{6}$/);
    const verified = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        email: 'pat@auditworks.example',
        code: startVerify.body.mockCode,
      });
    expect(verified.status).toBe(200);
    expect(verified.body.verified).toBe(true);

    const device = await request(app)
      .post('/push/devices')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ token: 'mock-device-token-12345', platform: 'mock' });
    expect(device.status).toBe(201);

    await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        circles: [{
          name: 'Gatehouse Morning',
          shiftLabel: 'Early',
          days: [1, 3, 5],
          departureWindow: '07:00-07:20',
          seats: 2,
        }],
      });
    circleId = (await request(app)
      .get('/circles')
      .set('Authorization', `Bearer ${organiserToken}`)).body.circles[0].id;

    const join = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ message: 'Same corridor' });
    expect(join.status).toBe(201);
    await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ requestId: join.body.request.id });

    await request(app)
      .post('/jobs/generate-journeys')
      .set('Authorization', `Bearer ${organiserToken}`);
    await request(app)
      .post('/jobs/advance-confirmation-windows')
      .set('Authorization', `Bearer ${organiserToken}`);

    journeyId = (await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`)).body.journey.id;

    resetPushDeliveryProvider();
    const confirm = await request(app)
      .post(`/journeys/${journeyId}/confirm`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'pilot-confirm-1')
      .send({ status: 'travelling' });
    expect(confirm.status).toBe(200);

    const deliveriesAfterConfirm = getPushDeliveryProvider().listDeliveries();
    expect(deliveriesAfterConfirm.some((item) => item.type === 'journeyConfirmation')).toBe(true);

    const cancel = await request(app)
      .post(`/journeys/${journeyId}/cancel`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'pilot-cancel-1')
      .send({ reason: 'Vehicle unavailable' });
    expect(cancel.status).toBe(200);

    const deliveries = await request(app)
      .get('/push/deliveries')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(deliveries.status).toBe(200);
    expect(deliveries.body.deliveries.some((item: { type: string }) => item.type === 'cancellation')).toBe(true);
  });
});
