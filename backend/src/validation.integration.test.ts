import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();
const app = createApp();

describe('Pilot validation pack', () => {
  let token = '';
  let sessionId = '';

  beforeAll(async () => {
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
        name: 'Validation Co',
        slug: 'validation',
        domain: 'validation.example',
        invitationCode: 'VALID-1',
        worksites: { create: { name: 'Lab' } },
      },
      include: { worksites: true },
    });

    const registered = await request(app).post('/auth/register').send({
      email: 'facilitator@validation.example',
      password: 'Password123!',
      firstName: 'Facilitator',
      initials: 'FA',
      worksiteId: workplace.worksites[0].id,
      homeArea: 'Lab',
      corridor: 'Lab to gate',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'passenger',
      availableSeats: 0,
      invitationCode: 'VALID-1',
    });
    expect(registered.status).toBe(201);
    token = registered.body.accessToken as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('supports checklist, patch, summary and markdown export', async () => {
    const checklist = await request(app)
      .get('/validation/checklist')
      .set('Authorization', `Bearer ${token}`);
    expect(checklist.status).toBe(200);
    expect(checklist.body.tasks.length).toBe(9);
    expect(checklist.body.severities).toEqual(
      expect.arrayContaining(['critical', 'high', 'medium', 'low']),
    );
    expect(checklist.body.tasks.map((task: { key: string }) => task.key)).toEqual(
      expect.arrayContaining(['accountEntry', 'linkedAccounts']),
    );
    expect(checklist.body.outcomes).toEqual([
      'completed',
      'completed_with_help',
      'not_completed',
    ]);
    expect(checklist.body.devices).toEqual(
      expect.arrayContaining(['android', 'ios', 'web', 'mock', 'other']),
    );

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/validation/checklist')
        .set('Authorization', `Bearer ${token}`);
      expect(ok.status).toBe(200);
    }
    const validationReadLimited = await request(app)
      .get('/validation/checklist')
      .set('Authorization', `Bearer ${token}`);
    expect(validationReadLimited.status).toBe(429);
    expect(validationReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(validationReadLimited.headers['retry-after']).toBe(
      String(validationReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const rejected = await request(app)
      .post('/validation/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        participantAlias: 'P-bad',
        taskOutcomes: { privacy: 'skipped' },
      });
    expect(rejected.status).toBe(400);

    const created = await request(app)
      .post('/validation/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        participantAlias: 'P-201',
        device: 'Android',
        taskOutcomes: {
          privacy: 'completed',
          setup: 'completed',
          match: 'completed',
          join: 'completed',
          journey: 'completed',
          dataControl: 'completed',
          safetyLimits: 'completed',
        },
        observations: 'Clear on privacy limits',
        severity: 'low',
      });
    expect(created.status).toBe(201);
    expect(created.body.session.device).toBe('android');
    sessionId = created.body.session.id as string;

    const patched = await request(app)
      .patch(`/validation/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ recommendedAction: 'Keep privacy copy as-is' });
    expect(patched.status).toBe(200);
    expect(patched.body.session.recommendedAction).toContain('privacy');

    const audit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${token}`);
    expect(audit.status).toBe(200);
    const recorded = (
      audit.body.events as Array<{ type: string; payload?: Record<string, unknown> }>
    ).find((event) => event.type === 'validation_session_recorded');
    expect(recorded).toBeDefined();
    expect(recorded?.payload?.participantAlias).toBe('P-201');
    expect(recorded?.payload?.device).toBe('android');
    expect(recorded?.payload?.hasObservations).toBe(true);
    expect(JSON.stringify(recorded?.payload ?? {})).not.toContain(
      'Clear on privacy limits',
    );
    const updated = (
      audit.body.events as Array<{ type: string; payload?: Record<string, unknown> }>
    ).find((event) => event.type === 'validation_session_updated');
    expect(updated).toBeDefined();
    expect(updated?.payload?.hasRecommendedAction).toBe(true);
    expect(JSON.stringify(updated?.payload ?? {})).not.toContain(
      'Keep privacy copy as-is',
    );

    const summary = await request(app)
      .get('/validation/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(summary.status).toBe(200);
    expect(summary.body.summary.sessionCount).toBeGreaterThanOrEqual(1);

    const exported = await request(app)
      .get('/validation/export?format=markdown')
      .set('Authorization', `Bearer ${token}`);
    expect(exported.status).toBe(200);
    expect(exported.text).toContain('P-201');
    expect(exported.text).toContain('# Coleggo prototype validation export');

    resetRateLimits();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .get('/validation/export?format=markdown')
        .set('Authorization', `Bearer ${token}`);
      expect([200, 429]).toContain(response.status);
    }
    const exportLimited = await request(app)
      .get('/validation/export?format=markdown')
      .set('Authorization', `Bearer ${token}`);
    expect(exportLimited.status).toBe(429);
    expect(exportLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(exportLimited.headers['retry-after']).toBe(
      String(exportLimited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });
});
