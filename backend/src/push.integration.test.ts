import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetPushDeliveryProvider } from './lib/pushDelivery';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();
const app = createApp();

describe('Pilot push client APIs', () => {
  let token = '';

  beforeAll(async () => {
    resetRateLimits();
    resetPushDeliveryProvider();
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
        name: 'Push Co',
        slug: 'pushco',
        domain: 'push.example',
        invitationCode: 'PUSH-1',
        worksites: { create: { name: 'Yard' } },
      },
      include: { worksites: true },
    });

    const registered = await request(app).post('/auth/register').send({
      email: 'ops@push.example',
      password: 'Password123!',
      firstName: 'Ops',
      initials: 'OP',
      worksiteId: workplace.worksites[0].id,
      homeArea: 'Yard',
      corridor: 'Yard to gate',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 2,
      invitationCode: 'PUSH-1',
    });
    expect(registered.status).toBe(201);
    token = registered.body.accessToken as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lists devices, saves quiet hours, and records deferred test pushes', async () => {
    const device = await request(app)
      .post('/push/devices')
      .set('Authorization', `Bearer ${token}`)
      .send({ token: 'mock-stable-token-abcdef', platform: 'mock' });
    expect(device.status).toBe(201);

    const devices = await request(app)
      .get('/push/devices')
      .set('Authorization', `Bearer ${token}`);
    expect(devices.status).toBe(200);
    expect(devices.body.devices.length).toBeGreaterThan(0);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/push/devices')
        .set('Authorization', `Bearer ${token}`);
      expect(ok.status).toBe(200);
    }
    const pushReadLimited = await request(app)
      .get('/push/devices')
      .set('Authorization', `Bearer ${token}`);
    expect(pushReadLimited.status).toBe(429);
    expect(pushReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(pushReadLimited.headers['retry-after']).toBe(
      String(pushReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const audit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${token}`);
    expect(audit.status).toBe(200);
    const registered = (audit.body.events as Array<{ type: string; payload?: Record<string, unknown> }>).find(
      (event) => event.type === 'push_device_registered',
    );
    expect(registered).toBeDefined();
    expect(registered?.payload?.platform).toBe('mock');
    expect(registered?.payload?.created).toBe(true);
    expect(registered?.payload?.tokenSuffix).toBe('cdef');
    expect(JSON.stringify(registered?.payload ?? {})).not.toContain(
      'mock-stable-token-abcdef',
    );

    const removed = await request(app)
      .delete('/push/devices/mock-stable-token-abcdef')
      .set('Authorization', `Bearer ${token}`);
    expect(removed.status).toBe(204);

    const afterRemove = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${token}`);
    const removedEvent = (
      afterRemove.body.events as Array<{ type: string; payload?: Record<string, unknown> }>
    ).find((event) => event.type === 'push_device_removed');
    expect(removedEvent).toBeDefined();
    expect(removedEvent?.payload?.platform).toBe('mock');
    expect(removedEvent?.payload?.tokenSuffix).toBe('cdef');

    const reRegister = await request(app)
      .post('/push/devices')
      .set('Authorization', `Bearer ${token}`)
      .send({ token: 'mock-stable-token-abcdef', platform: 'mock' });
    expect(reRegister.status).toBe(201);

    const prefs = await request(app)
      .patch('/auth/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ quietHoursStart: 0, quietHoursEnd: 1439 });
    expect(prefs.status).toBe(200);

    const loaded = await request(app)
      .get('/auth/preferences')
      .set('Authorization', `Bearer ${token}`);
    expect(loaded.body.quietHoursStart).toBe(0);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/auth/preferences')
        .set('Authorization', `Bearer ${token}`);
      expect(ok.status).toBe(200);
    }
    const authReadLimited = await request(app)
      .get('/auth/preferences')
      .set('Authorization', `Bearer ${token}`);
    expect(authReadLimited.status).toBe(429);
    expect(authReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(authReadLimited.headers['retry-after']).toBe(
      String(authReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const testPush = await request(app)
      .post('/push/test')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Quiet hours check', body: 'Should be deferred' });
    expect(testPush.status).toBe(201);
    expect(testPush.body.delivery.quietHoursDeferred).toBe(true);

    const afterTest = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${token}`);
    const testEvent = (
      afterTest.body.events as Array<{ type: string; payload?: Record<string, unknown> }>
    ).find((event) => event.type === 'push_test_sent');
    expect(testEvent).toBeDefined();
    expect(testEvent?.payload?.quietHoursDeferred).toBe(true);
    expect(testEvent?.payload?.notificationId).toBe(testPush.body.notification.id);
    expect(JSON.stringify(testEvent?.payload ?? {})).not.toContain('Should be deferred');
    expect(JSON.stringify(testEvent?.payload ?? {})).not.toContain('Quiet hours check');

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post('/push/devices')
        .set('Authorization', `Bearer ${token}`)
        .send({ token: `mock-rate-token-${attempt}-abcdef`, platform: 'mock' });
      expect([201, 429]).toContain(response.status);
    }
    const deviceLimited = await request(app)
      .post('/push/devices')
      .set('Authorization', `Bearer ${token}`)
      .send({ token: 'mock-rate-token-overflow-abcdef', platform: 'mock' });
    expect(deviceLimited.status).toBe(429);
    expect(deviceLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(deviceLimited.headers['retry-after']).toBe(
      String(deviceLimited.body.retryAfterSeconds),
    );

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/push/test')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Rate probe', body: 'Probe body text' });
      expect([201, 429]).toContain(response.status);
    }
    const testLimited = await request(app)
      .post('/push/test')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Rate probe', body: 'Probe body text' });
    expect(testLimited.status).toBe(429);
    expect(testLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(testLimited.headers['retry-after']).toBe(
      String(testLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const mine = await request(app)
      .get('/push/deliveries?mine=true')
      .set('Authorization', `Bearer ${token}`);
    expect(mine.status).toBe(200);
    expect(mine.body.deliveries.length).toBeGreaterThan(0);
  });
});
