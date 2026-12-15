import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetMockSpans } from './lib/mockOtel';
import { resetRateLimits } from './lib/rateLimit';
import { resetRequestSamples } from './lib/requestMetrics';

const prisma = new PrismaClient();
const app = createApp();

describe('Pilot observability', () => {
  let token = '';

  beforeAll(async () => {
    resetRateLimits();
    resetRequestSamples();
    resetMockSpans();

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
        name: 'Observability Co',
        slug: 'observe',
        domain: 'observe.example',
        invitationCode: 'OBS-1',
        worksites: { create: { name: 'Ops desk' } },
      },
      include: { worksites: true },
    });

    const registered = await request(app).post('/auth/register').send({
      email: 'ops@observe.example',
      password: 'Password123!',
      firstName: 'Ops',
      initials: 'OP',
      worksiteId: workplace.worksites[0].id,
      homeArea: 'Ops desk',
      corridor: 'Ops to gate',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 2,
      invitationCode: 'OBS-1',
    });
    expect(registered.status).toBe(201);
    token = registered.body.accessToken as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('accepts attested client crash reports and exposes mock traces plus error budget', async () => {
    const rejected = await request(app)
      .post('/telemetry/events')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Coleggo-Attestation', 'mock-fail')
      .send({
        kind: 'crash',
        message: 'Should be rejected by mock attestation',
        platform: 'flutter-test',
      });
    expect(rejected.status).toBe(403);

    const created = await request(app)
      .post('/telemetry/events')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Coleggo-Attestation', 'mock-ok')
      .send({
        kind: 'crash',
        message: 'Null check operator used on a null value during sync',
        stack: 'FakeStack\n  at Sync.fromServer',
        platform: 'iOS',
        appVersion: '0.1.0+pilot',
        metadata: { screen: 'circles' },
      });
    expect(created.status).toBe(201);
    expect(created.body.event.attestationState).toBe('verified');

    const listed = await request(app)
      .get('/telemetry/events')
      .set('Authorization', `Bearer ${token}`);
    expect(listed.status).toBe(200);
    expect(listed.body.events.length).toBeGreaterThan(0);
    expect(listed.body.events[0].platform).toBe('ios');

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/telemetry/events')
        .set('Authorization', `Bearer ${token}`);
      expect(ok.status).toBe(200);
    }
    const telemetryReadLimited = await request(app)
      .get('/telemetry/events')
      .set('Authorization', `Bearer ${token}`);
    expect(telemetryReadLimited.status).toBe(429);
    expect(telemetryReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(telemetryReadLimited.headers['retry-after']).toBe(
      String(telemetryReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const traces = await request(app)
      .get('/telemetry/traces')
      .set('Authorization', `Bearer ${token}`);
    expect(traces.status).toBe(200);
    expect(traces.body.exporter).toBe('mock-otel-json');
    expect(traces.body.spans.length).toBeGreaterThan(0);

    const attestation = await request(app)
      .get('/telemetry/attestation')
      .set('Authorization', `Bearer ${token}`);
    expect(attestation.status).toBe(200);
    expect(attestation.body.provider).toBe('mock');
    expect(attestation.body.header).toBe('X-Coleggo-Attestation');
    expect(Array.isArray(attestation.body.tokens)).toBe(true);

    const slo = await request(app)
      .get('/metrics/slo')
      .set('Authorization', `Bearer ${token}`);
    expect(slo.status).toBe(200);
    expect(slo.body.slo).toHaveProperty('errorBudgetRemaining');
    expect(slo.body.slo).toHaveProperty('burningErrorBudget');
    expect(slo.body.slo.targets.maxP95LatencyMs).toBe(800);
  });
});
