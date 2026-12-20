import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();
const app = createApp();

describe('Phase 2 workplace operating system', () => {
  let worksiteId = '';
  let organiserToken = '';
  let passengerToken = '';
  let circleId = '';
  let passengerProfileId = '';
  let messageId = '';

  beforeAll(async () => {
    resetRateLimits();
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
        name: 'Riverworks',
        slug: 'riverworks',
        domain: 'riverworks.example',
        allowedDomains: ['riverworks-partners.example'],
        invitationCode: 'RIVER-PILOT',
        verificationValidDays: 90,
        worksites: { create: { name: 'Quayside' } },
      },
      include: { worksites: true },
    });
    worksiteId = workplace.worksites[0].id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('resolves invitation codes to workplace worksites', async () => {
    const response = await request(app)
      .post('/auth/redeem-invite')
      .send({ invitationCode: 'RIVER-PILOT' });
    expect(response.status).toBe(200);
    expect(response.body.workplace.worksites[0].id).toBe(worksiteId);

    const viaWorkplaces = await request(app)
      .post('/workplaces/invite/resolve')
      .send({ invitationCode: 'RIVER-PILOT' });
    expect(viaWorkplaces.status).toBe(200);
    expect(viaWorkplaces.body.workplace.worksites[0].id).toBe(worksiteId);

    const resolveEvents = await prisma.domainEvent.findMany({
      where: { type: 'workplace_invitation_resolved' },
      orderBy: { createdAt: 'asc' },
    });
    expect(resolveEvents.length).toBeGreaterThanOrEqual(2);
    expect(resolveEvents.some((event) => event.payload && (event.payload as { source?: string }).source === 'auth_redeem')).toBe(true);
    expect(resolveEvents.some((event) => event.payload && (event.payload as { source?: string }).source === 'workplace_resolve')).toBe(true);
    expect(JSON.stringify(resolveEvents.map((event) => event.payload))).not.toContain('RIVER-PILOT');

    resetRateLimits();
    const missingAuth = await request(app)
      .post('/auth/redeem-invite')
      .send({ invitationCode: 'MISSING-CODE' });
    expect(missingAuth.status).toBe(404);
    const missingWorkplace = await request(app)
      .post('/workplaces/invite/resolve')
      .send({ invitationCode: 'MISSING-CODE' });
    expect(missingWorkplace.status).toBe(404);
    const invalidFormat = await request(app)
      .post('/auth/redeem-invite')
      .send({ invitationCode: 'ab' });
    expect(invalidFormat.status).toBe(400);

    const failEvents = await prisma.domainEvent.findMany({
      where: { type: 'workplace_invitation_resolve_failed' },
      orderBy: { createdAt: 'asc' },
    });
    expect(failEvents.length).toBeGreaterThanOrEqual(3);
    expect(
      failEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { source?: string; reason?: string }).source === 'auth_redeem' &&
          (event.payload as { reason?: string }).reason === 'not_found',
      ),
    ).toBe(true);
    expect(
      failEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { source?: string; reason?: string }).source === 'workplace_resolve' &&
          (event.payload as { reason?: string }).reason === 'not_found',
      ),
    ).toBe(true);
    expect(
      failEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string }).reason === 'invalid_format' &&
          (event.payload as { codeLength?: number }).codeLength === 2,
      ),
    ).toBe(true);
    expect(JSON.stringify(failEvents.map((event) => event.payload))).not.toContain('MISSING-CODE');

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const ok = await request(app)
        .post('/auth/redeem-invite')
        .send({ invitationCode: 'MISSING-CODE' });
      expect([404, 429]).toContain(ok.status);
    }
    const limited = await request(app)
      .post('/workplaces/invite/resolve')
      .send({ invitationCode: 'MISSING-CODE' });
    expect(limited.status).toBe(429);
    expect(limited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(limited.headers['retry-after']).toBe(
      String(limited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const areas = await request(app).get('/workplaces/areas');
    expect(areas.status).toBe(200);
    expect(areas.body.areas).toEqual([]);
    expect(String(areas.body.note)).toMatch(/neighbourhood or town/);
  });

  it('registers with invitation and renews domain verification', async () => {
    const organiser = await request(app).post('/auth/register').send({
      email: 'ops@riverworks.example',
      password: 'Password123!',
      firstName: 'Owen',
      initials: 'OW',
      worksiteId,
      homeArea: 'Digbeth',
      corridor: 'Digbeth to quayside',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 3,
      invitationCode: 'RIVER-PILOT',
    });
    expect(organiser.status).toBe(201);
    organiserToken = organiser.body.accessToken;

    const organiserStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ email: 'ops@riverworks.example' });
    expect(organiserStart.status).toBe(200);
    const organiserVerified = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        email: 'ops@riverworks.example',
        code: organiserStart.body.mockCode,
      });
    expect(organiserVerified.status).toBe(200);
    expect(organiserVerified.body.verified).toBe(true);

    const meetingPlaces = await request(app)
      .get('/places/meeting')
      .query({ q: 'solihull', region: 'GB' })
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(meetingPlaces.status).toBe(200);
    expect(meetingPlaces.body.region).toBe('GB');
    expect(
      meetingPlaces.body.places.some(
        (place: { label: string }) => place.label.toLowerCase().includes('solihull'),
      ),
    ).toBe(true);
    const unauthPlaces = await request(app).get('/places/meeting');
    expect(unauthPlaces.status).toBe(401);

    const passenger = await request(app).post('/auth/register').send({
      email: 'pat@riverworks-partners.example',
      password: 'Password123!',
      firstName: 'Pat',
      initials: 'PA',
      worksiteId,
      homeArea: 'Digbeth',
      corridor: 'Digbeth to quayside',
      days: [1, 3, 5],
      arrivalMinutes: 520,
      departureMinutes: 1040,
      role: 'passenger',
      availableSeats: 0,
      invitationCode: 'RIVER-PILOT',
    });
    expect(passenger.status).toBe(201);
    passengerToken = passenger.body.accessToken;
    passengerProfileId = passenger.body.user.profile.id;

    const startVerify = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ email: 'pat@riverworks-partners.example' });
    expect(startVerify.status).toBe(200);
    expect(startVerify.body.mockCode).toMatch(/^\d{6}$/);
    const verified = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        email: 'pat@riverworks-partners.example',
        code: startVerify.body.mockCode,
      });
    expect(verified.status).toBe(200);
    expect(verified.body.verified).toBe(true);
    expect(verified.body.expiresAt).toBeTruthy();
  });

  it('supports organiser pause, seats, backup nomination and attendance summary', async () => {
    const migrated = await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        circles: [{
          name: 'Digbeth Morning Circle',
          shiftLabel: 'Early',
          days: [1, 3, 5],
          departureWindow: '07:05-07:20',
          seats: 2,
        }],
      });
    expect(migrated.status).toBe(200);
    circleId = (await request(app)
      .get('/circles')
      .set('Authorization', `Bearer ${organiserToken}`)).body.circles[0].id;

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/circles')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(ok.status).toBe(200);
    }
    const circlesReadLimited = await request(app)
      .get('/circles')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(circlesReadLimited.status).toBe(429);
    expect(circlesReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(circlesReadLimited.headers['retry-after']).toBe(
      String(circlesReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const join = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ message: 'Same corridor' });
    expect(join.status).toBe(201);

    await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ requestId: join.body.request.id });

    resetRateLimits();
    for (let i = 0; i < 10; i += 1) {
      const probe = await request(app)
        .post(`/circles/${circleId}/join`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .set('Idempotency-Key', `join-rate-probe-${i}`)
        .send({ message: 'rate probe' });
      expect([400, 409]).toContain(probe.status);
    }
    const joinLimited = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'join-rate-probe-limited')
      .send({ message: 'rate probe' });
    expect(joinLimited.status).toBe(429);
    expect(joinLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(joinLimited.headers['retry-after']).toBe(
      String(joinLimited.body.retryAfterSeconds),
    );
    const joinLimitEvents = await prisma.domainEvent.findMany({
      where: { type: 'rate_limit_exceeded' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    expect(joinLimitEvents.length).toBeGreaterThan(0);
    expect(
      joinLimitEvents.some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'join';
      }),
    ).toBe(true);
    resetRateLimits();

    const seats = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ seats: 3 });
    expect(seats.status).toBe(200);
    expect(seats.body.circle.seats).toBe(3);

    const seatsTooLow = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ seats: 1 });
    expect(seatsTooLow.status).toBe(400);

    const days = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ days: [1, 2, 4] });
    expect(days.status).toBe(200);
    expect(days.body.circle.days).toEqual([1, 2, 4]);

    const meetingPlace = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ meetingPlaceId: 'gb-sol-station' });
    expect(meetingPlace.status).toBe(200);
    expect(meetingPlace.body.circle.meetingPlaceId).toBe('gb-sol-station');
    expect(meetingPlace.body.circle.meetingPointLabel.toLowerCase()).toContain(
      'solihull',
    );
    expect(meetingPlace.body.circle.meetingPlaceApproxLatitude).toBeCloseTo(
      52.4144,
      3,
    );
    expect(meetingPlace.body.circle.meetingPlaceApproxLongitude).toBeCloseTo(
      -1.7559,
      3,
    );
    const unknownPlace = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ meetingPlaceId: 'gb-not-real' });
    expect(unknownPlace.status).toBe(400);

    resetRateLimits();
    for (let i = 0; i < 20; i += 1) {
      const ok = await request(app)
        .patch(`/circles/${circleId}`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ days: [1, 2, 4] });
      expect(ok.status).toBe(200);
    }
    const settingsLimited = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ days: [1, 2, 4] });
    expect(settingsLimited.status).toBe(429);
    expect(settingsLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(settingsLimited.headers['retry-after']).toBe(
      String(settingsLimited.body.retryAfterSeconds),
    );

    const settingsNotes = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(settingsNotes.status).toBe(200);
    const settingsTitles = (
      settingsNotes.body.notifications as Array<{ title: string; type: string }>
    ).map((note) => note.title);
    expect(settingsTitles.filter((title) => title === 'Circle settings updated').length).toBeGreaterThanOrEqual(
      2,
    );

    const backup = await request(app)
      .post(`/circles/${circleId}/backup-driver`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ profileId: passengerProfileId });
    expect(backup.status).toBe(200);
    expect(backup.body.circle.backupDriverId).toBe(passengerProfileId);

    const circleDetails = await request(app)
      .get(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(circleDetails.status).toBe(200);
    const organiserProfileId = (
      circleDetails.body.members as Array<{ id: string; role: string }>
    ).find((member) => member.role === 'organiser' || member.role === 'driver')?.id;
    expect(organiserProfileId).toBeTruthy();

    const demoteLead = await request(app)
      .post(`/circles/${circleId}/backup-driver`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'backup-demote-lead')
      .send({ profileId: organiserProfileId });
    expect(demoteLead.status).toBe(409);
    expect(demoteLead.body.error).toMatch(/cannot be demoted/i);

    resetRateLimits();
    for (let i = 0; i < 10; i += 1) {
      const ok = await request(app)
        .post(`/circles/${circleId}/backup-driver`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `backup-driver-limit-${i}`)
        .send({ profileId: passengerProfileId });
      expect(ok.status).toBe(200);
    }
    const backupLimited = await request(app)
      .post(`/circles/${circleId}/backup-driver`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'backup-driver-limit-blocked')
      .send({ profileId: passengerProfileId });
    expect(backupLimited.status).toBe(429);
    expect(backupLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(backupLimited.headers['retry-after']).toBe(
      String(backupLimited.body.retryAfterSeconds),
    );

    resetRateLimits();
    for (let i = 0; i < 20; i += 1) {
      const ok = await request(app)
        .post(`/circles/${circleId}/pause-participation`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .set('Idempotency-Key', `pause-participation-limit-${i}`)
        .send({});
      expect(ok.status).toBe(400);
    }
    const pauseParticipationLimited = await request(app)
      .post(`/circles/${circleId}/pause-participation`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'pause-participation-limit-blocked')
      .send({});
    expect(pauseParticipationLimited.status).toBe(429);
    expect(pauseParticipationLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(pauseParticipationLimited.headers['retry-after']).toBe(
      String(pauseParticipationLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const soleLeadLeave = await request(app)
      .post(`/circles/${circleId}/leave`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'leave-sole-organiser');
    expect(soleLeadLeave.status).toBe(409);
    expect(soleLeadLeave.body.error).toMatch(/only organiser/i);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post(`/circles/${circleId}/leave`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `leave-probe-${attempt}`);
      expect([409, 429]).toContain(response.status);
    }
    const leaveLimited = await request(app)
      .post(`/circles/${circleId}/leave`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'leave-probe-overflow');
    expect(leaveLimited.status).toBe(429);
    expect(leaveLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(leaveLimited.headers['retry-after']).toBe(
      String(leaveLimited.body.retryAfterSeconds),
    );
    const leaveLimitEvents = await prisma.domainEvent.findMany({
      where: { type: 'rate_limit_exceeded' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    expect(
      leaveLimitEvents.some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'circle-leave';
      }),
    ).toBe(true);
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const acceptProbe = await request(app)
        .post(`/circles/${circleId}/accept`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `accept-rate-probe-${attempt}`)
        .send({ requestId: 'missing-request' });
      expect([400, 404, 409, 429]).toContain(acceptProbe.status);
    }
    const acceptLimited = await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'accept-rate-probe-overflow')
      .send({ requestId: 'missing-request' });
    expect(acceptLimited.status).toBe(429);
    expect(acceptLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(acceptLimited.headers['retry-after']).toBe(
      String(acceptLimited.body.retryAfterSeconds),
    );
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const declineProbe = await request(app)
        .post(`/circles/${circleId}/decline`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `decline-rate-probe-${attempt}`)
        .send({ requestId: 'missing-request' });
      expect([400, 404, 409, 429]).toContain(declineProbe.status);
    }
    const declineLimited = await request(app)
      .post(`/circles/${circleId}/decline`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'decline-rate-probe-overflow')
      .send({ requestId: 'missing-request' });
    expect(declineLimited.status).toBe(429);
    expect(declineLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(declineLimited.headers['retry-after']).toBe(
      String(declineLimited.body.retryAfterSeconds),
    );
    const membershipLimitEvents = await prisma.domainEvent.findMany({
      where: { type: 'rate_limit_exceeded' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    expect(
      membershipLimitEvents.some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'circle-accept';
      }),
    ).toBe(true);
    expect(
      membershipLimitEvents.some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'circle-decline';
      }),
    ).toBe(true);
    resetRateLimits();

    const audit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(audit.status).toBe(200);
    const events = audit.body.events as Array<{ type: string; subjectId: string }>;
    expect(
      events.some(
        (event) =>
          event.type === 'circle_backup_nominated' && event.subjectId === circleId,
      ),
    ).toBe(true);

    const paused = await request(app)
      .post(`/circles/${circleId}/pause`)
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(paused.status).toBe(200);
    expect(paused.body.circle.state).toBe('paused');

    const resumed = await request(app)
      .post(`/circles/${circleId}/resume`)
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(resumed.status).toBe(200);
    expect(['active', 'full']).toContain(resumed.body.circle.state);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post(`/circles/${circleId}/pause`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `pause-probe-${attempt}`);
      expect([200, 409, 429]).toContain(response.status);
    }
    const pauseLimited = await request(app)
      .post(`/circles/${circleId}/pause`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'pause-probe-overflow');
    expect(pauseLimited.status).toBe(429);
    expect(pauseLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(pauseLimited.headers['retry-after']).toBe(
      String(pauseLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const pauseAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(pauseAudit.status).toBe(200);
    const pauseEvents = pauseAudit.body.events as Array<{ type: string; subjectId: string }>;
    expect(
      pauseEvents.some(
        (event) => event.type === 'circle_paused' && event.subjectId === circleId,
      ),
    ).toBe(true);
    expect(
      pauseEvents.some(
        (event) => event.type === 'circle_resumed' && event.subjectId === circleId,
      ),
    ).toBe(true);

    const passengerNotes = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(passengerNotes.status).toBe(200);
    const notes = passengerNotes.body.notifications as Array<{ title: string; type: string }>;
    expect(notes.some((note) => note.title === 'Circle paused' && note.type === 'system')).toBe(
      true,
    );
    expect(notes.some((note) => note.title === 'Circle resumed' && note.type === 'system')).toBe(
      true,
    );

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/notifications')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(ok.status).toBe(200);
    }
    const notifListLimited = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(notifListLimited.status).toBe(429);
    expect(notifListLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(notifListLimited.headers['retry-after']).toBe(
      String(notifListLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    for (let i = 0; i < 30; i += 1) {
      const ok = await request(app)
        .post('/notifications/read-all')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(ok.status).toBe(200);
    }
    const notifReadLimited = await request(app)
      .post('/notifications/read-all')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(notifReadLimited.status).toBe(429);
    expect(notifReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(notifReadLimited.headers['retry-after']).toBe(
      String(notifReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const summary = await request(app)
      .get(`/circles/${circleId}/attendance-summary`)
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(summary.status).toBe(200);
    expect(Array.isArray(summary.body.summaries)).toBe(true);
    expect(summary.body.note).toMatch(/confirmation snapshot/i);
  });

  it('supports secure circle messaging, reporting and corridor metrics', async () => {
    await prisma.profile.update({
      where: { id: passengerProfileId },
      data: { workplaceVerified: false, verifiedAt: null },
    });
    const blockedMessage = await request(app)
      .post(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'msg-unverified')
      .send({ body: 'Should be blocked until verified.' });
    expect(blockedMessage.status).toBe(403);
    expect(blockedMessage.body.error).toMatch(/Verify your workplace email before messaging/i);
    const blockedInbox = await request(app)
      .get(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(blockedInbox.status).toBe(403);

    const reverifyStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ email: 'pat@riverworks-partners.example' });
    expect(reverifyStart.status).toBe(200);
    const reverify = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        email: 'pat@riverworks-partners.example',
        code: reverifyStart.body.mockCode,
      });
    expect(reverify.status).toBe(200);
    expect(reverify.body.verified).toBe(true);

    const sent = await request(app)
      .post(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'msg-1')
      .send({ body: 'Shall we meet by the station entrance?' });
    expect(sent.status).toBe(201);
    expect(sent.body.message.deliveryState).toBe('stored');
    messageId = sent.body.message.id;

    const messageAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(messageAudit.status).toBe(200);
    expect(
      (messageAudit.body.events as Array<{
        type: string;
        payload?: { circleId?: string; body?: string };
      }>).some(
        (event) =>
          event.type === 'message_sent'
          && event.payload?.circleId === circleId
          && event.payload?.body === undefined,
      ),
    ).toBe(true);

    const listed = await request(app)
      .get(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(listed.status).toBe(200);
    expect(listed.body.messages.length).toBe(1);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get(`/circles/${circleId}/messages`)
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(ok.status).toBe(200);
    }
    const messagesReadLimited = await request(app)
      .get(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(messagesReadLimited.status).toBe(429);
    expect(messagesReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(messagesReadLimited.headers['retry-after']).toBe(
      String(messagesReadLimited.body.retryAfterSeconds),
    );

    resetRateLimits();
    for (let i = 0; i < 20; i += 1) {
      const probe = await request(app)
        .post(`/circles/${circleId}/messages`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .set('Idempotency-Key', `msg-rate-probe-${i}`)
        .send({ body: `Rate probe ${i}` });
      expect([201, 429]).toContain(probe.status);
    }
    const messageSendLimited = await request(app)
      .post(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'msg-rate-probe-limited')
      .send({ body: 'Rate probe limited' });
    expect(messageSendLimited.status).toBe(429);
    expect(messageSendLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(messageSendLimited.headers['retry-after']).toBe(
      String(messageSendLimited.body.retryAfterSeconds),
    );
    const messageLimitEvents = await prisma.domainEvent.findMany({
      where: { type: 'rate_limit_exceeded' },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    expect(messageLimitEvents.length).toBeGreaterThan(0);
    expect(
      messageLimitEvents.some((event) => {
        const payload = event.payload as { keyPrefix?: string } | null;
        return payload?.keyPrefix === 'message';
      }),
    ).toBe(true);
    resetRateLimits();
    resetRateLimits();

    const notesBeforeRisky = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(notesBeforeRisky.status).toBe(200);
    const messageNotesBefore = (
      notesBeforeRisky.body.notifications as Array<{ title: string }>
    ).filter((note) => note.title === 'New circle message').length;

    const risky = await request(app)
      .post(`/circles/${circleId}/messages`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ body: 'Come to my house address tonight' });
    expect(risky.status).toBe(201);
    expect(risky.body.message.deliveryState).toBe('flagged');

    const notesAfterRisky = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(notesAfterRisky.status).toBe(200);
    const messageNotesAfter = (
      notesAfterRisky.body.notifications as Array<{ title: string }>
    ).filter((note) => note.title === 'New circle message').length;
    expect(messageNotesAfter).toBe(messageNotesBefore);

    const report = await request(app)
      .post(`/messages/${messageId}/report`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ reason: 'Looks fine but testing report path' });
    expect(report.status).toBe(201);

    const queue = await request(app)
      .get('/moderation/reports')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(queue.status).toBe(200);
    expect(queue.body.count).toBeGreaterThan(0);
    expect(queue.body.reports[0].id).toBe(report.body.report.id);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/moderation/reports')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(ok.status).toBe(200);
    }
    const moderationReadLimited = await request(app)
      .get('/moderation/reports')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(moderationReadLimited.status).toBe(429);
    expect(moderationReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(moderationReadLimited.headers['retry-after']).toBe(
      String(moderationReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const probe = await request(app)
        .post(`/messages/${messageId}/report`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `message-report-rate-probe-${attempt}`)
        .send({ reason: 'Rate probe report' });
      expect([201, 409, 429]).toContain(probe.status);
    }
    const messageReportLimited = await request(app)
      .post(`/messages/${messageId}/report`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'message-report-rate-probe-overflow')
      .send({ reason: 'Rate probe report' });
    expect(messageReportLimited.status).toBe(429);
    expect(messageReportLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(messageReportLimited.headers['retry-after']).toBe(
      String(messageReportLimited.body.retryAfterSeconds),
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
        return payload?.keyPrefix === 'message-report';
      }),
    ).toBe(true);
    resetRateLimits();

    const reviewed = await request(app)
      .patch(`/moderation/reports/${report.body.report.id}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'moderation-review-1')
      .send({ status: 'reviewed' });
    expect(reviewed.status).toBe(200);
    expect(reviewed.body.report.status).toBe('reviewed');

    const dismissedThenEscalate = await request(app)
      .patch(`/moderation/reports/${report.body.report.id}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'moderation-dismiss-1')
      .send({ status: 'dismissed' });
    expect(dismissedThenEscalate.status).toBe(200);
    expect(dismissedThenEscalate.body.report.status).toBe('dismissed');

    const illegal = await request(app)
      .patch(`/moderation/reports/${report.body.report.id}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'moderation-illegal-1')
      .send({ status: 'escalated' });
    expect(illegal.status).toBe(409);
    expect(illegal.body.error).toMatch(/Cannot move moderation report/);

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const probe = await request(app)
        .patch(`/moderation/reports/${report.body.report.id}`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `moderation-review-rate-probe-${attempt}`)
        .send({ status: 'escalated' });
      expect([409, 429]).toContain(probe.status);
    }
    const moderationReviewLimited = await request(app)
      .patch(`/moderation/reports/${report.body.report.id}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'moderation-review-rate-probe-overflow')
      .send({ status: 'escalated' });
    expect(moderationReviewLimited.status).toBe(429);
    expect(moderationReviewLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(moderationReviewLimited.headers['retry-after']).toBe(
      String(moderationReviewLimited.body.retryAfterSeconds),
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
        return payload?.keyPrefix === 'moderation-review';
      }),
    ).toBe(true);
    resetRateLimits();

    const prefsInvalid = await request(app)
      .patch('/auth/preferences')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ quietHoursStart: 99999 });
    expect(prefsInvalid.status).toBe(400);

    const prefs = await request(app)
      .patch('/auth/preferences')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ quietHoursStart: 22 * 60, quietHoursEnd: 7 * 60 });
    expect(prefs.status).toBe(200);
    expect(prefs.body.quietHoursStart).toBe(22 * 60);

    const prefsAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(prefsAudit.status).toBe(200);
    expect(
      (prefsAudit.body.events as Array<{ type: string; payload?: { reason?: string } }>).some(
        (event) => event.type === 'preferences_failed' && event.payload?.reason === 'invalid_format',
      ),
    ).toBe(true);
    expect(
      (prefsAudit.body.events as Array<{ type: string }>).some(
        (event) => event.type === 'preferences_updated',
      ),
    ).toBe(true);

    const metrics = await request(app)
      .get('/metrics/efficiency')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(metrics.status).toBe(200);
    expect(metrics.body.metrics.corridorDensity[0].corridor).toBe('Digbeth to quayside');
  });

  it('shows invitation to members and only lets organisers rotate it', async () => {
    const passengerView = await request(app)
      .get('/workplaces/me/invitation')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(passengerView.status).toBe(200);
    expect(passengerView.body.invitationCode).toBeTruthy();
    expect(passengerView.body.canRotate).toBe(false);
    expect(passengerView.body.workplaceVerified).toBe(true);

    const passengerRotate = await request(app)
      .post('/workplaces/me/invitation/rotate')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(passengerRotate.status).toBe(403);
    expect(passengerRotate.body.error).toMatch(/organisers/i);

    const organiserUser = await prisma.user.findFirst({
      where: { email: 'ops@riverworks.example' },
      include: { profile: true },
    });
    expect(organiserUser?.profile).toBeTruthy();
    await prisma.profile.update({
      where: { id: organiserUser!.profile!.id },
      data: { workplaceVerified: false, verifiedAt: null },
    });
    const unverifiedView = await request(app)
      .get('/workplaces/me/invitation')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(unverifiedView.status).toBe(200);
    expect(unverifiedView.body.invitationCode).toBeNull();
    expect(unverifiedView.body.canRotate).toBe(false);
    expect(unverifiedView.body.workplaceVerified).toBe(false);
    const unverifiedRotate = await request(app)
      .post('/workplaces/me/invitation/rotate')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(unverifiedRotate.status).toBe(403);
    expect(unverifiedRotate.body.error).toMatch(/Verify your workplace email before rotating/i);

    const reverifyStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ email: 'ops@riverworks.example' });
    expect(reverifyStart.status).toBe(200);
    const reverify = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        email: 'ops@riverworks.example',
        code: reverifyStart.body.mockCode,
      });
    expect(reverify.status).toBe(200);
    expect(reverify.body.verified).toBe(true);

    const current = await request(app)
      .get('/workplaces/me/invitation')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(current.status).toBe(200);
    expect(current.body.invitationCode).toBeTruthy();
    expect(current.body.canRotate).toBe(true);
    expect(current.body.workplaceVerified).toBe(true);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/workplaces/me/invitation')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(ok.status).toBe(200);
    }
    const workplacesReadLimited = await request(app)
      .get('/workplaces/me/invitation')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(workplacesReadLimited.status).toBe(429);
    expect(workplacesReadLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(workplacesReadLimited.headers['retry-after']).toBe(
      String(workplacesReadLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const rotated = await request(app)
      .post('/workplaces/me/invitation/rotate')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(rotated.status).toBe(200);
    expect(rotated.body.invitationCode).not.toBe(current.body.invitationCode);
    expect(rotated.body.canRotate).toBe(true);

    const rotateAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(rotateAudit.status).toBe(200);
    expect(
      (rotateAudit.body.events as Array<{ type: string; payload?: { rotated?: boolean } }>).some(
        (event) =>
          event.type === 'workplace_invitation_rotated' && event.payload?.rotated === true,
      ),
    ).toBe(true);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/workplaces/me/invitation/rotate')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect([200, 429]).toContain(response.status);
    }
    const rotateLimited = await request(app)
      .post('/workplaces/me/invitation/rotate')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(rotateLimited.status).toBe(429);
    expect(rotateLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(rotateLimited.headers['retry-after']).toBe(
      String(rotateLimited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });

  it('transfers organiser responsibility so the former lead can leave', async () => {
    resetRateLimits();
    for (let i = 0; i < 10; i += 1) {
      const ok = await request(app)
        .post(`/circles/${circleId}/transfer-organiser`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `transfer-organiser-limit-${i}`)
        .send({});
      expect(ok.status).toBe(400);
    }
    const transferLimited = await request(app)
      .post(`/circles/${circleId}/transfer-organiser`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'transfer-organiser-limit-blocked')
      .send({});
    expect(transferLimited.status).toBe(429);
    expect(transferLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(transferLimited.headers['retry-after']).toBe(
      String(transferLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const transfer = await request(app)
      .post(`/circles/${circleId}/transfer-organiser`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'transfer-organiser-1')
      .send({ profileId: passengerProfileId });
    expect(transfer.status).toBe(200);

    const transferNotes = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(transferNotes.status).toBe(200);
    const transferTitles = (
      transferNotes.body.notifications as Array<{ title: string }>
    ).map((note) => note.title);
    expect(transferTitles).toContain('You are now the organiser');

    const leaveAfterTransfer = await request(app)
      .post(`/circles/${circleId}/leave`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'leave-after-transfer');
    expect(leaveAfterTransfer.status).toBe(200);
    expect(leaveAfterTransfer.body.left).toBe(true);

    const leaveNotes = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(leaveNotes.status).toBe(200);
    expect(
      (leaveNotes.body.notifications as Array<{ title: string }>).some(
        (note) => note.title === 'Member left the Circle',
      ),
    ).toBe(true);

    const details = await request(app)
      .get(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(details.status).toBe(200);
    const roles = (details.body.members as Array<{ id: string; role: string }>)
      .map((member) => `${member.id}:${member.role}`);
    expect(roles.some((entry) => entry === `${passengerProfileId}:organiser`)).toBe(true);
  });
});
