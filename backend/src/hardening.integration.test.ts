import request from 'supertest';
import { PrismaClient, RequestStatus } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();
const app = createApp();

describe('Pilot hardening steps', () => {
  let worksiteId = '';
  let token = '';
  let circleId = '';
  let userId = '';

  beforeAll(async () => {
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
        name: 'Hardening Co',
        slug: 'hardening',
        domain: 'hardening.example',
        invitationCode: 'HARDEN-1',
        worksites: { create: { name: 'Yard' } },
      },
      include: { worksites: true },
    });
    worksiteId = workplace.worksites[0].id;

    const register = await request(app).post('/auth/register').send({
      email: 'ops@hardening.example',
      password: 'Password123!',
      firstName: 'Harper',
      initials: 'HA',
      worksiteId,
      homeArea: 'Yard',
      corridor: 'Yard to dock',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 2,
      invitationCode: 'HARDEN-1',
    });
    token = register.body.accessToken;
    userId = register.body.user.id;

    const startVerify = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'ops@hardening.example' });
    expect(startVerify.status).toBe(200);
    const verified = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${token}`)
      .send({
        email: 'ops@hardening.example',
        code: startVerify.body.mockCode,
      });
    expect(verified.status).toBe(200);
    expect(verified.body.verified).toBe(true);

    await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        circles: [{
          name: 'Dock Circle',
          shiftLabel: 'Early',
          days: [1, 3, 5],
          departureWindow: '07:00-07:15',
          seats: 2,
        }],
      });
    circleId = (await request(app)
      .get('/circles')
      .set('Authorization', `Bearer ${token}`)).body.circles[0].id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('reports readiness, meeting-point/cost-share, incidents and validation notes', async () => {
    const ready = await request(app).get('/health/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.database).toBe('up');

    const patched = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-patch-1')
      .send({
        meetingPointLabel: 'Dock gate public shelter',
        costShareAgreement: 'Optional weekly fuel share between colleagues',
        costShareAmountPence: 250,
      });
    expect(patched.status).toBe(200);
    expect(patched.body.circle.meetingPointLabel).toContain('Dock gate');
    const meetingPointEvents = await prisma.domainEvent.findMany({
      where: { type: 'circle_meeting_point_updated', subjectId: circleId },
    });
    expect(meetingPointEvents.length).toBeGreaterThan(0);
    const costSharePatchEvents = await prisma.domainEvent.findMany({
      where: { type: 'circle_cost_share_updated', subjectId: circleId },
    });
    expect(
      costSharePatchEvents.some(
        (event) => (event.payload as { via?: string } | null)?.via === 'patch',
      ),
    ).toBe(true);

    const clearedViaPatch = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-patch-clear-cost-share')
      .send({
        costShareAgreement: null,
        costShareAmountPence: null,
      });
    expect(clearedViaPatch.status).toBe(200);
    expect(clearedViaPatch.body.circle.costShareAgreement).toBeNull();
    expect(clearedViaPatch.body.circle.corridorBand).toBeNull();
    const costShareClearedEvents = await prisma.domainEvent.findMany({
      where: { type: 'circle_cost_share_cleared', subjectId: circleId },
    });
    expect(costShareClearedEvents.length).toBeGreaterThan(0);

    const incident = await request(app)
      .post('/incidents')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-incident-1')
      .send({
        circleId,
        category: 'reliability',
        summary: 'Driver cancelled repeatedly without nominating backup.',
      });
    expect(incident.status).toBe(201);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/incidents')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-incident-probe-${attempt}`)
        .send({
          circleId,
          category: 'reliability',
          summary: 'x',
        });
      expect([400, 429]).toContain(response.status);
    }
    const incidentLimited = await request(app)
      .post('/incidents')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-incident-probe-overflow')
      .send({
        circleId,
        category: 'reliability',
        summary: 'x',
      });
    expect(incidentLimited.status).toBe(429);
    expect(incidentLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(incidentLimited.headers['retry-after']).toBe(
      String(incidentLimited.body.retryAfterSeconds),
    );
    const incidentReportLimitEvents = await prisma.domainEvent.findMany({
      where: { type: 'rate_limit_exceeded' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    expect(
      incidentReportLimitEvents.some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'incident-report';
      }),
    ).toBe(true);
    resetRateLimits();

    const queue = await request(app)
      .get('/incidents')
      .set('Authorization', `Bearer ${token}`);
    expect(queue.status).toBe(200);
    expect(queue.body.count).toBeGreaterThan(0);
    expect(queue.body.incidents[0].id).toBe(incident.body.incident.id);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/incidents')
        .set('Authorization', `Bearer ${token}`);
      expect(ok.status).toBe(200);
    }
    const incidentsReadLimited = await request(app)
      .get('/incidents')
      .set('Authorization', `Bearer ${token}`);
    expect(incidentsReadLimited.status).toBe(429);
    expect(incidentsReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(incidentsReadLimited.headers['retry-after']).toBe(
      String(incidentsReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const acknowledged = await request(app)
      .patch(`/incidents/${incident.body.incident.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-incident-ack-1')
      .send({ status: 'acknowledged' });
    expect(acknowledged.status).toBe(200);
    expect(acknowledged.body.incident.status).toBe('acknowledged');

    const resolved = await request(app)
      .patch(`/incidents/${incident.body.incident.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-incident-resolve-1')
      .send({ status: 'resolved' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.incident.status).toBe('resolved');

    const reopen = await request(app)
      .patch(`/incidents/${incident.body.incident.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-incident-reopen-1')
      .send({ status: 'submitted' });
    expect(reopen.status).toBe(409);

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .patch(`/incidents/${incident.body.incident.id}`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-incident-update-probe-${attempt}`)
        .send({ status: 'submitted' });
      expect([409, 429]).toContain(response.status);
    }
    const updateLimited = await request(app)
      .patch(`/incidents/${incident.body.incident.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-incident-update-probe-overflow')
      .send({ status: 'submitted' });
    expect(updateLimited.status).toBe(429);
    expect(updateLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(updateLimited.headers['retry-after']).toBe(
      String(updateLimited.body.retryAfterSeconds),
    );
    const incidentUpdateLimitEvents = await prisma.domainEvent.findMany({
      where: { type: 'rate_limit_exceeded' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    expect(
      incidentUpdateLimitEvents.some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'incident-update';
      }),
    ).toBe(true);
    resetRateLimits();

    const session = await request(app)
      .post('/validation/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        participantAlias: 'P-101',
        device: 'Android',
        taskOutcomes: { privacy: 'completed', join: 'completed' },
        observations: 'Understood workplace verification limits.',
        severity: 'low',
      });
    expect(session.status).toBe(201);
    expect(session.body.session.device).toBe('android');

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/validation/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          participantAlias: 'x',
          taskOutcomes: { privacy: 'completed' },
        });
      expect([400, 429]).toContain(response.status);
    }
    const sessionLimited = await request(app)
      .post('/validation/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        participantAlias: 'x',
        taskOutcomes: { privacy: 'completed' },
      });
    expect(sessionLimited.status).toBe(429);
    expect(sessionLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(sessionLimited.headers['retry-after']).toBe(
      String(sessionLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'validation-session';
      }),
    ).toBe(true);
    resetRateLimits();

    const sessionId = session.body.session.id as string;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .patch(`/validation/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ participantAlias: 'x' });
      expect([400, 429]).toContain(response.status);
    }
    const sessionUpdateLimited = await request(app)
      .patch(`/validation/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ participantAlias: 'x' });
    expect(sessionUpdateLimited.status).toBe(429);
    expect(sessionUpdateLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(sessionUpdateLimited.headers['retry-after']).toBe(
      String(sessionUpdateLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'validation-session-update';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .get('/validation/export')
        .set('Authorization', `Bearer ${token}`);
      expect([200, 429]).toContain(response.status);
    }
    const exportLimited = await request(app)
      .get('/validation/export')
      .set('Authorization', `Bearer ${token}`);
    expect(exportLimited.status).toBe(429);
    expect(exportLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(exportLimited.headers['retry-after']).toBe(
      String(exportLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'validation-export';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/journeys/probe-cancel/cancel')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-journey-cancel-probe-${attempt}`)
        .send({ reason: '' });
      expect([400, 429]).toContain(response.status);
    }
    const cancelLimited = await request(app)
      .post('/journeys/probe-cancel/cancel')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-journey-cancel-probe-overflow')
      .send({ reason: '' });
    expect(cancelLimited.status).toBe(429);
    expect(cancelLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(cancelLimited.headers['retry-after']).toBe(
      String(cancelLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'journey-cancel';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/journeys/probe-backup/backup')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-journey-backup-probe-${attempt}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const backupLimited = await request(app)
      .post('/journeys/probe-backup/backup')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-journey-backup-probe-overflow')
      .send({});
    expect(backupLimited.status).toBe(429);
    expect(backupLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(backupLimited.headers['retry-after']).toBe(
      String(backupLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'journey-backup';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/circles/probe-pause/pause')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-circle-pause-probe-${attempt}`)
        .send({});
      expect([400, 403, 429]).toContain(response.status);
    }
    const pauseLimited = await request(app)
      .post('/circles/probe-pause/pause')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-circle-pause-probe-overflow')
      .send({});
    expect(pauseLimited.status).toBe(429);
    expect(pauseLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(pauseLimited.headers['retry-after']).toBe(
      String(pauseLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'circle-pause';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .patch(`/circles/${circleId}`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-circle-settings-probe-${attempt}`)
        .send({ seats: 0 });
      expect([400, 429]).toContain(response.status);
    }
    const settingsLimited = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-circle-settings-probe-overflow')
      .send({ seats: 0 });
    expect(settingsLimited.status).toBe(429);
    expect(settingsLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(settingsLimited.headers['retry-after']).toBe(
      String(settingsLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'circle-settings';
      }),
    ).toBe(true);
    resetRateLimits();

    const listed = await request(app)
      .get('/validation/sessions')
      .set('Authorization', `Bearer ${token}`);
    expect(listed.body.sessions.length).toBeGreaterThan(0);
  });

  it('expires stale join requests and returns extended efficiency metrics', async () => {
    await prisma.commuteRequest.create({
      data: {
        circleId,
        requesterId: userId,
        type: 'join',
        status: RequestStatus.pending,
        message: 'stale',
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
    });

    const expired = await request(app)
      .post('/jobs/expire-requests')
      .set('Authorization', `Bearer ${token}`);
    expect(expired.status).toBe(200);
    expect(expired.body.expired).toBeGreaterThanOrEqual(1);

    const metrics = await request(app)
      .get('/metrics/efficiency')
      .set('Authorization', `Bearer ${token}`);
    expect(metrics.status).toBe(200);
    expect(metrics.body.metrics).toHaveProperty('lateCancellationRate');
    expect(metrics.body.metrics).toHaveProperty('medianTimeToConfirmMinutes');

    const mine = await request(app)
      .get('/requests/mine')
      .set('Authorization', `Bearer ${token}`);
    expect(mine.status).toBe(200);
    expect(Array.isArray(mine.body.requests)).toBe(true);
    const expiredRow = mine.body.requests.find(
      (row: { status: string }) => row.status === 'expired',
    );
    expect(expiredRow).toBeTruthy();
    expect(expiredRow.expiresAt).toBeTruthy();
    expect(new Date(expiredRow.expiresAt).getTime()).toBe(
      new Date(expiredRow.createdAt).getTime() + 7 * 24 * 60 * 60 * 1000,
    );
    expect(expiredRow.requesterProfileId).toBeTruthy();

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/requests/mine')
        .set('Authorization', `Bearer ${token}`);
      expect(ok.status).toBe(200);
    }
    const requestsMineLimited = await request(app)
      .get('/requests/mine')
      .set('Authorization', `Bearer ${token}`);
    expect(requestsMineLimited.status).toBe(429);
    expect(requestsMineLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(requestsMineLimited.headers['retry-after']).toBe(
      String(requestsMineLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const suggestion = await request(app)
      .get(`/circles/${circleId}/cost-share-suggestion?band=medium`)
      .set('Authorization', `Bearer ${token}`);
    expect(suggestion.status).toBe(200);
    expect(suggestion.body.suggestion.amountPence).toBeGreaterThan(0);

    const applied = await request(app)
      .post(`/circles/${circleId}/cost-share/apply`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-cost-share-1')
      .send({ corridorBand: 'medium' });
    expect(applied.status).toBe(200);
    expect(applied.body.circle.costShareAmountPence).toBeGreaterThan(0);
    expect(applied.body.circle.corridorBand).toBe('medium');
    expect(applied.body.suggestion.disclaimer.toLowerCase()).toContain('payments');

    const longBand = await request(app)
      .post(`/circles/${circleId}/cost-share/apply`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-cost-share-long')
      .send({ corridorBand: 'long' });
    expect(longBand.status).toBe(200);
    expect(longBand.body.circle.corridorBand).toBe('long');
    expect(longBand.body.circle.costShareAmountPence).toBeGreaterThan(
      applied.body.circle.costShareAmountPence,
    );

    const detail = await request(app)
      .get(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.corridorBand).toBe('long');
    expect(detail.body.costShareAmountPence).toBe(
      longBand.body.circle.costShareAmountPence,
    );

    const remembered = await request(app)
      .get(`/circles/${circleId}/cost-share-suggestion`)
      .set('Authorization', `Bearer ${token}`);
    expect(remembered.status).toBe(200);
    expect(remembered.body.suggestion.assumptions.corridorBand).toBe('long');

    const cleared = await request(app)
      .post(`/circles/${circleId}/cost-share/apply`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-cost-share-clear')
      .send({ clear: true });
    expect(cleared.status).toBe(200);
    expect(cleared.body.circle.costShareAgreement).toBeNull();
    expect(cleared.body.circle.costShareAmountPence).toBeNull();
    expect(cleared.body.circle.corridorBand).toBeNull();

    resetRateLimits();
    for (let i = 0; i < 10; i += 1) {
      const ok = await request(app)
        .post(`/circles/${circleId}/cost-share/apply`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-cost-share-limit-${i}`)
        .send({ corridorBand: 'medium' });
      expect(ok.status).toBe(200);
    }
    const costShareLimited = await request(app)
      .post(`/circles/${circleId}/cost-share/apply`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-cost-share-limit-blocked')
      .send({ corridorBand: 'medium' });
    expect(costShareLimited.status).toBe(429);
    expect(costShareLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(costShareLimited.headers['retry-after']).toBe(
      String(costShareLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'cost-share-apply';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post(`/circles/${circleId}/backup-driver`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-backup-driver-probe-${attempt}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const backupDriverLimited = await request(app)
      .post(`/circles/${circleId}/backup-driver`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-backup-driver-probe-overflow')
      .send({});
    expect(backupDriverLimited.status).toBe(429);
    expect(backupDriverLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(backupDriverLimited.headers['retry-after']).toBe(
      String(backupDriverLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'backup-driver';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post(`/circles/${circleId}/transfer-organiser`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-transfer-organiser-probe-${attempt}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const transferLimited = await request(app)
      .post(`/circles/${circleId}/transfer-organiser`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-transfer-organiser-probe-overflow')
      .send({});
    expect(transferLimited.status).toBe(429);
    expect(transferLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(transferLimited.headers['retry-after']).toBe(
      String(transferLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'transfer-organiser';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post('/requests/probe-cancel/cancel')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-request-cancel-probe-${attempt}`)
        .send({});
      expect([400, 404, 429]).toContain(response.status);
    }
    const requestCancelLimited = await request(app)
      .post('/requests/probe-cancel/cancel')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-request-cancel-probe-overflow')
      .send({});
    expect(requestCancelLimited.status).toBe(429);
    expect(requestCancelLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(requestCancelLimited.headers['retry-after']).toBe(
      String(requestCancelLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'request-cancel';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post(`/circles/${circleId}/pause-participation`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', `harden-pause-participation-probe-${attempt}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const pauseParticipationLimited = await request(app)
      .post(`/circles/${circleId}/pause-participation`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'harden-pause-participation-probe-overflow')
      .send({});
    expect(pauseParticipationLimited.status).toBe(429);
    expect(pauseParticipationLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(pauseParticipationLimited.headers['retry-after']).toBe(
      String(pauseParticipationLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'pause-participation';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const response = await request(app)
        .post('/notifications/read-all')
        .set('Authorization', `Bearer ${token}`);
      expect([200, 429]).toContain(response.status);
    }
    const notifReadLimited = await request(app)
      .post('/notifications/read-all')
      .set('Authorization', `Bearer ${token}`);
    expect(notifReadLimited.status).toBe(429);
    expect(notifReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(notifReadLimited.headers['retry-after']).toBe(
      String(notifReadLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'notif-read';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/legal-holds')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect([400, 403, 429]).toContain(response.status);
    }
    const legalHoldLimited = await request(app)
      .post('/legal-holds')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(legalHoldLimited.status).toBe(429);
    expect(legalHoldLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(legalHoldLimited.headers['retry-after']).toBe(
      String(legalHoldLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'legal-hold';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post('/push/devices')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const pushDeviceLimited = await request(app)
      .post('/push/devices')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(pushDeviceLimited.status).toBe(429);
    expect(pushDeviceLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(pushDeviceLimited.headers['retry-after']).toBe(
      String(pushDeviceLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'push-device';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/push/test')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'x', body: 'x' });
      expect([400, 429]).toContain(response.status);
    }
    const pushTestLimited = await request(app)
      .post('/push/test')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'x', body: 'x' });
    expect(pushTestLimited.status).toBe(429);
    expect(pushTestLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(pushTestLimited.headers['retry-after']).toBe(
      String(pushTestLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'push-test';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/workplaces/me/invitation/rotate')
        .set('Authorization', `Bearer ${token}`);
      expect([200, 403, 429]).toContain(response.status);
    }
    const inviteRotateLimited = await request(app)
      .post('/workplaces/me/invitation/rotate')
      .set('Authorization', `Bearer ${token}`);
    expect(inviteRotateLimited.status).toBe(429);
    expect(inviteRotateLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(inviteRotateLimited.headers['retry-after']).toBe(
      String(inviteRotateLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'invite-rotate';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/jobs/expire-requests')
        .set('Authorization', `Bearer ${token}`);
      expect([200, 403, 429]).toContain(response.status);
    }
    const manualJobLimited = await request(app)
      .post('/jobs/expire-requests')
      .set('Authorization', `Bearer ${token}`);
    expect(manualJobLimited.status).toBe(429);
    expect(manualJobLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(manualJobLimited.headers['retry-after']).toBe(
      String(manualJobLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'manual-job';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const response = await request(app)
        .post('/telemetry/events')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const telemetryLimited = await request(app)
      .post('/telemetry/events')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(telemetryLimited.status).toBe(429);
    expect(telemetryLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(telemetryLimited.headers['retry-after']).toBe(
      String(telemetryLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'telemetry';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .patch('/auth/preferences')
        .set('Authorization', `Bearer ${token}`)
        .send({ quietHoursStart: -1 });
      expect([400, 429]).toContain(response.status);
    }
    const preferencesLimited = await request(app)
      .patch('/auth/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ quietHoursStart: -1 });
    expect(preferencesLimited.status).toBe(429);
    expect(preferencesLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(preferencesLimited.headers['retry-after']).toBe(
      String(preferencesLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'preferences';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/auth/set-password')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const setPasswordLimited = await request(app)
      .post('/auth/set-password')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(setPasswordLimited.status).toBe(429);
    expect(setPasswordLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(setPasswordLimited.headers['retry-after']).toBe(
      String(setPasswordLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'set-password';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/auth/verify-workplace')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const verifyWorkplaceLimited = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(verifyWorkplaceLimited.status).toBe(429);
    expect(verifyWorkplaceLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(verifyWorkplaceLimited.headers['retry-after']).toBe(
      String(verifyWorkplaceLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'verify-workplace';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/auth/migrate')
        .set('Authorization', `Bearer ${token}`)
        .send({ circles: 'bad' });
      expect([400, 429]).toContain(response.status);
    }
    const migrateLimited = await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${token}`)
      .send({ circles: 'bad' });
    expect(migrateLimited.status).toBe(429);
    expect(migrateLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(migrateLimited.headers['retry-after']).toBe(
      String(migrateLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'migrate';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post('/auth/login')
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const loginLimited = await request(app)
      .post('/auth/login')
      .send({});
    expect(loginLimited.status).toBe(429);
    expect(loginLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(loginLimited.headers['retry-after']).toBe(
      String(loginLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'login';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/auth/register-account')
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const registerAccountLimited = await request(app)
      .post('/auth/register-account')
      .send({});
    expect(registerAccountLimited.status).toBe(429);
    expect(registerAccountLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(registerAccountLimited.headers['retry-after']).toBe(
      String(registerAccountLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'register-account';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 60; attempt += 1) {
      const response = await request(app)
        .get('/metrics/efficiency')
        .set('Authorization', `Bearer ${token}`);
      expect([200, 429]).toContain(response.status);
    }
    const metricsLimited = await request(app)
      .get('/metrics/efficiency')
      .set('Authorization', `Bearer ${token}`);
    expect(metricsLimited.status).toBe(429);
    expect(metricsLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(metricsLimited.headers['retry-after']).toBe(
      String(metricsLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'metrics';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 60; attempt += 1) {
      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect([200, 429]).toContain(response.status);
    }
    const authReadLimited = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(authReadLimited.status).toBe(429);
    expect(authReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(authReadLimited.headers['retry-after']).toBe(
      String(authReadLimited.body.retryAfterSeconds),
    );
    expect(
      (
        await prisma.domainEvent.findMany({
          where: { type: 'rate_limit_exceeded' },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      ).some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'auth-read';
      }),
    ).toBe(true);
  });
});
