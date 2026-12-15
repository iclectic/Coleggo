import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';
import { resetRequestSamples } from './lib/requestMetrics';

const prisma = new PrismaClient();
const app = createApp();

describe('Phase 3 hard reliability', () => {
  let worksiteId = '';
  let organiserToken = '';
  let passengerToken = '';
  let passengerUserId = '';
  let circleId = '';
  let journeyId = '';
  let messageId = '';
  let reportId = '';

  beforeAll(async () => {
    resetRateLimits();
    resetRequestSamples();
    await prisma.$transaction([
      prisma.incidentReport.deleteMany(),
      prisma.validationSession.deleteMany(),
      prisma.messageModerationReport.deleteMany(),
      prisma.message.deleteMany(),
      prisma.messageThread.deleteMany(),
      prisma.domainEvent.deleteMany(),
      prisma.devicePushToken.deleteMany(),
      prisma.legalHold.deleteMany(),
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
        name: 'Audit Works',
        slug: 'audit-works',
        domain: 'auditworks.example',
        invitationCode: 'AUDIT-PILOT',
        worksites: { create: { name: 'Dockside' } },
      },
      include: { worksites: true },
    });
    worksiteId = workplace.worksites[0].id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers users with approximate corridor fields and builds a circle', async () => {
    const organiser = await request(app).post('/auth/register').send({
      email: 'ops@auditworks.example',
      password: 'Password123!',
      firstName: 'Owen',
      initials: 'OW',
      worksiteId,
      homeArea: 'Digbeth',
      corridor: 'Digbeth to dockside',
      postcodeDistrict: 'B5',
      approxLatitude: 52.475,
      approxLongitude: -1.885,
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 3,
      invitationCode: 'AUDIT-PILOT',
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
      homeArea: 'Deritend',
      corridor: 'Digbeth to dockside',
      postcodeDistrict: 'B5',
      approxLatitude: 52.476,
      approxLongitude: -1.884,
      days: [2, 4],
      arrivalMinutes: 520,
      departureMinutes: 1040,
      role: 'passenger',
      availableSeats: 0,
      invitationCode: 'AUDIT-PILOT',
    });
    expect(passenger.status).toBe(201);
    passengerToken = passenger.body.accessToken;
    passengerUserId = passenger.body.user.id;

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

    await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        circles: [{
          name: 'Dockside Evening Circle',
          shiftLabel: 'Late',
          days: [1, 3, 5],
          departureWindow: '17:30-18:00',
          seats: 1,
        }],
      });

    circleId = (await request(app)
      .get('/circles')
      .set('Authorization', `Bearer ${organiserToken}`)).body.circles[0].id;

    const join = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ message: 'Same district' });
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

    const next = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(next.status).toBe(200);
    journeyId = next.body.journey.id;
  });

  it('audits confirm, cancel, message report and moderation escalation', async () => {
    const confirm = await request(app)
      .post(`/journeys/${journeyId}/confirm`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'p3-confirm-1')
      .send({ status: 'travelling' });
    expect(confirm.status).toBe(200);

    const cancel = await request(app)
      .post(`/journeys/${journeyId}/cancel`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'p3-cancel-1')
      .send({ reason: 'Vehicle unavailable' });
    expect(cancel.status).toBe(200);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post(`/journeys/${journeyId}/cancel`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `p3-cancel-probe-${attempt}`)
        .send({ reason: 'x' });
      // Already-cancelled journeys may return 200 because same-state transitions are allowed.
      expect([200, 400, 429]).toContain(response.status);
    }
    const cancelLimited = await request(app)
      .post(`/journeys/${journeyId}/cancel`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'p3-cancel-probe-overflow')
      .send({ reason: 'x' });
    expect(cancelLimited.status).toBe(429);
    expect(cancelLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(cancelLimited.headers['retry-after']).toBe(
      String(cancelLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const sent = await request(app)
      .post(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ body: 'Thanks for arranging a backup.' });
    expect(sent.status).toBe(201);
    messageId = sent.body.message.id;

    const report = await request(app)
      .post(`/messages/${messageId}/report`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ reason: 'Testing escalation path' });
    expect(report.status).toBe(201);
    reportId = report.body.report.id;

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post(`/messages/${messageId}/report`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `p3-report-probe-${attempt}`)
        .send({ reason: 'x' });
      expect([400, 409, 429]).toContain(response.status);
    }
    const reportLimited = await request(app)
      .post(`/messages/${messageId}/report`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'p3-report-probe-overflow')
      .send({ reason: 'x' });
    expect(reportLimited.status).toBe(429);
    expect(reportLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(reportLimited.headers['retry-after']).toBe(
      String(reportLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const escalated = await request(app)
      .patch(`/moderation/reports/${reportId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'p3-escalate-1')
      .send({ status: 'escalated', note: 'Needs human review' });
    expect(escalated.status).toBe(200);
    expect(escalated.body.report.status).toBe('escalated');
    expect(escalated.body.messageDeliveryState).toBe('removed');

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .patch(`/moderation/reports/${reportId}`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `p3-review-probe-${attempt}`)
        .send({ status: 'reviewed' });
      expect([200, 409, 429]).toContain(response.status);
    }
    const reviewLimited = await request(app)
      .patch(`/moderation/reports/${reportId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'p3-review-probe-overflow')
      .send({ status: 'reviewed' });
    expect(reviewLimited.status).toBe(429);
    expect(reviewLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(reviewLimited.headers['retry-after']).toBe(
      String(reviewLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const events = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(events.status).toBe(200);
    const types = events.body.events.map((event: { type: string }) => event.type);
    expect(types).toEqual(expect.arrayContaining([
      'journey_cancelled',
      'moderation_reported',
      'moderation_escalated',
      'membership_accepted',
    ]));
  });

  it('exposes capacity hints, SLO snapshot and data export', async () => {
    const efficiency = await request(app)
      .get('/metrics/efficiency')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(efficiency.status).toBe(200);
    expect(Array.isArray(efficiency.body.metrics.capacityHints)).toBe(true);
    expect(efficiency.body.metrics.capacityHints[0].underServedDays).toEqual(
      expect.arrayContaining([2, 4]),
    );

    const efficiencyExport = await request(app)
      .get('/metrics/efficiency/export?format=markdown')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(efficiencyExport.status).toBe(200);
    expect(efficiencyExport.headers['content-type']).toMatch(/markdown/);
    expect(efficiencyExport.text).toContain('Coleggo corridor efficiency');
    expect(efficiencyExport.text).not.toMatch(/home address/i);

    const slo = await request(app)
      .get('/metrics/slo')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(slo.status).toBe(200);
    expect(slo.body.slo.requestCount).toBeGreaterThan(0);

    const exported = await request(app)
      .get('/auth/export')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(exported.status).toBe(200);
    expect(exported.body.user.email).toBe('pat@auditworks.example');
    expect(exported.body.user.profile.postcodeDistrict).toBe('B5');
    expect(Array.isArray(exported.body.auditEvents)).toBe(true);

    for (let i = 0; i < 4; i += 1) {
      const extraExport = await request(app)
        .get('/auth/export')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(extraExport.status).toBe(200);
    }
    const exportLimited = await request(app)
      .get('/auth/export')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(exportLimited.status).toBe(429);
    expect(exportLimited.body.error).toMatch(/account exports/i);
    expect(exportLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(exportLimited.headers['retry-after']).toBe(
      String(exportLimited.body.retryAfterSeconds),
    );

    const capacity = await request(app)
      .get('/metrics/capacity-hints')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(capacity.status).toBe(200);
    expect(Array.isArray(capacity.body.capacityHints)).toBe(true);
    expect(capacity.body).toHaveProperty('hintCount');
  });

  it('blocks account deletion under legal hold and applies retention', async () => {
    const placed = await request(app)
      .post('/legal-holds')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        scope: 'user',
        subjectId: passengerUserId,
        reason: 'Safety investigation',
      });
    expect(placed.status).toBe(201);
    expect(placed.body.hold.active).toBe(true);
    const holdId = placed.body.hold.id as string;

    const listed = await request(app)
      .get('/legal-holds')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(listed.status).toBe(200);
    expect(listed.body.canManage).toBe(true);
    expect(listed.body.scopes).toEqual(
      expect.arrayContaining(['global', 'user', 'workplace']),
    );
    expect(
      (listed.body.holds as Array<{ id: string }>).some((hold) => hold.id === holdId),
    ).toBe(true);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/legal-holds')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(ok.status).toBe(200);
    }
    const legalHoldsReadLimited = await request(app)
      .get('/legal-holds')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(legalHoldsReadLimited.status).toBe(429);
    expect(legalHoldsReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(legalHoldsReadLimited.headers['retry-after']).toBe(
      String(legalHoldsReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const passengerDenied = await request(app)
      .get('/legal-holds')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(passengerDenied.status).toBe(403);
    expect(passengerDenied.body.canManage).toBe(false);

    const blocked = await request(app)
      .delete('/auth/account')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(blocked.status).toBe(423);

    for (let i = 0; i < 4; i += 1) {
      const extraDelete = await request(app)
        .delete('/auth/account')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(extraDelete.status).toBe(423);
    }
    const deleteLimited = await request(app)
      .delete('/auth/account')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(deleteLimited.status).toBe(429);
    expect(deleteLimited.body.error).toMatch(/account deletion/i);
    expect(deleteLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(deleteLimited.headers['retry-after']).toBe(
      String(deleteLimited.body.retryAfterSeconds),
    );

    const privacy = await request(app)
      .get('/auth/privacy-status')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(privacy.status).toBe(200);
    expect(privacy.body.legalHoldActive).toBe(true);
    expect(privacy.body.retention.moderationReportsDays).toBe(365);

    const retention = await request(app)
      .post('/jobs/apply-retention')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(retention.status).toBe(200);
    expect(retention.body).toHaveProperty('reportsPurged');
    expect(retention.body).toHaveProperty('idempotencyPurged');

    const retentionAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(retentionAudit.status).toBe(200);
    expect(
      (retentionAudit.body.events as Array<{ type: string }>).some(
        (event) => event.type === 'retention_applied',
      ),
    ).toBe(true);
    expect(
      (retentionAudit.body.events as Array<{ type: string; payload?: Record<string, unknown> }>).some(
        (event) =>
          event.type === 'legal_hold_placed' &&
          event.payload?.reason === 'Safety investigation',
      ),
    ).toBe(true);

    const released = await request(app)
      .post(`/legal-holds/${holdId}/release`)
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(released.status).toBe(200);
    expect(released.body.hold.active).toBe(false);

    const afterRelease = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(
      (afterRelease.body.events as Array<{ type: string }>).some(
        (event) => event.type === 'legal_hold_released',
      ),
    ).toBe(true);

    const invalidGlobal = await request(app)
      .post('/legal-holds')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        scope: 'global',
        subjectId: passengerUserId,
        reason: 'Must not carry a subject',
      });
    expect(invalidGlobal.status).toBe(400);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/legal-holds')
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({
          scope: 'user',
          subjectId: passengerUserId,
          reason: `Rate probe hold ${attempt}`,
        });
      expect([201, 429]).toContain(response.status);
    }
    const holdLimited = await request(app)
      .post('/legal-holds')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        scope: 'user',
        subjectId: passengerUserId,
        reason: 'Rate probe overflow',
      });
    expect(holdLimited.status).toBe(429);
    expect(holdLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(holdLimited.headers['retry-after']).toBe(
      String(holdLimited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });
});
