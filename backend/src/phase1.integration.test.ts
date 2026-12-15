import bcrypt from 'bcrypt';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();
const app = createApp();

describe('Phase 1 production seam', () => {
  let worksiteId = '';
  let organiserToken = '';
  let passengerToken = '';
  let circleId = '';
  let journeyId = '';
  let backupDriverProfileId = '';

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
        name: 'Green Corridor Co',
        slug: 'green-corridor',
        domain: 'greencorridor.example',
        worksites: {
          create: {
            name: 'Riverside Campus',
            approxLatitude: 52.4862,
            approxLongitude: -1.8904,
          },
        },
      },
      include: { worksites: true },
    });
    worksiteId = workplace.worksites[0].id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lists workplaces without auth', async () => {
    const response = await request(app).get('/workplaces');
    expect(response.status).toBe(200);
    expect(response.body.workplaces[0].name).toBe('Green Corridor Co');

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app).get('/workplaces');
      expect(ok.status).toBe(200);
    }
    const workplacesPublicLimited = await request(app).get('/workplaces');
    expect(workplacesPublicLimited.status).toBe(429);
    expect(workplacesPublicLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(workplacesPublicLimited.headers['retry-after']).toBe(
      String(workplacesPublicLimited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });

  it('registers organiser and passenger, then verifies workplace', async () => {
    const organiser = await request(app).post('/auth/register').send({
      email: 'organiser@greencorridor.example',
      password: 'Password123!',
      firstName: 'Olivia',
      initials: 'OL',
      worksiteId,
      homeArea: 'Sparkbrook',
      corridor: 'Sparkbrook to riverside',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 3,
      vehicleSummary: 'hatchback',
      vehicleColour: 'Grey',
      vehicleRegistration: 'ab12 cde',
    });
    expect(organiser.status).toBe(201);
    expect(organiser.body.accessToken).toBeTruthy();
    expect(organiser.body.refreshToken).toBeTruthy();
    organiserToken = organiser.body.accessToken;

    const registerAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(registerAudit.status).toBe(200);
    expect(
      (registerAudit.body.events as Array<{ type: string; payload?: { method?: string } }>).some(
        (event) =>
          event.type === 'auth_account_registered'
          && event.payload?.method === 'email_full_profile',
      ),
    ).toBe(true);

    resetRateLimits();
    const duplicate = await request(app).post('/auth/register').send({
      email: 'organiser@greencorridor.example',
      password: 'Password123!',
      firstName: 'Owen',
      initials: 'OL',
      worksiteId,
      homeArea: 'Sparkbrook',
      corridor: 'Sparkbrook to riverside',
      days: [1, 2, 3, 4, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 3,
    });
    expect(duplicate.status).toBe(409);
    const registerFailEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_register_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      registerFailEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { source?: string; reason?: string; emailDomain?: string }).source ===
            'register' &&
          (event.payload as { reason?: string }).reason === 'email_taken' &&
          (event.payload as { emailDomain?: string }).emailDomain === 'greencorridor.example',
      ),
    ).toBe(true);
    expect(JSON.stringify(registerFailEvents.map((event) => event.payload))).not.toContain(
      'organiser@greencorridor.example',
    );
    expect(JSON.stringify(registerFailEvents.map((event) => event.payload))).not.toContain(
      'Password123!',
    );
    resetRateLimits();

    const passenger = await request(app).post('/auth/register').send({
      email: 'passenger@greencorridor.example',
      password: 'Password123!',
      firstName: 'Priya',
      initials: 'PR',
      worksiteId,
      homeArea: 'Sparkbrook',
      corridor: 'Sparkbrook to riverside',
      days: [1, 3, 5],
      arrivalMinutes: 520,
      departureMinutes: 1040,
      role: 'passenger',
      availableSeats: 0,
    });
    expect(passenger.status).toBe(201);
    passengerToken = passenger.body.accessToken;

    const startVerify = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ email: 'organiser@greencorridor.example' });
    expect(startVerify.status).toBe(200);
    expect(startVerify.body.sent).toBe(true);
    expect(startVerify.body.mockCode).toMatch(/^\d{6}$/);

    const verified = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        email: 'organiser@greencorridor.example',
        code: startVerify.body.mockCode,
      });
    expect(verified.status).toBe(200);
    expect(verified.body.verified).toBe(true);

    const verifyAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(verifyAudit.status).toBe(200);
    expect(
      (verifyAudit.body.events as Array<{ type: string }>).some(
        (event) => event.type === 'workplace_verify_code_sent',
      ),
    ).toBe(true);
    expect(
      (verifyAudit.body.events as Array<{ type: string }>).some(
        (event) => event.type === 'workplace_verified',
      ),
    ).toBe(true);

    resetRateLimits();
    const mismatchStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ email: 'outsider@example.com' });
    expect(mismatchStart.status).toBe(400);
    expect(mismatchStart.body.sent).toBe(false);

    const mismatch = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ email: 'outsider@example.com', code: '123456' });
    expect(mismatch.status).toBe(200);
    expect(mismatch.body.verified).toBe(false);
    const verifyFailEvents = await prisma.domainEvent.findMany({
      where: { type: 'workplace_verify_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      verifyFailEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string; emailDomain?: string }).reason ===
            'domain_mismatch' &&
          (event.payload as { emailDomain?: string }).emailDomain === 'example.com',
      ),
    ).toBe(true);
    expect(JSON.stringify(verifyFailEvents.map((event) => event.payload))).not.toContain(
      'outsider@example.com',
    );
    resetRateLimits();

    const refresh = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: organiser.body.refreshToken });
    expect(refresh.status).toBe(200);
    expect(refresh.body.accessToken).toBeTruthy();
    organiserToken = refresh.body.accessToken;

    const refreshEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_token_refreshed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(refreshEvents.length).toBeGreaterThanOrEqual(1);
    expect(
      refreshEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { method?: string }).method === 'refresh_token',
      ),
    ).toBe(true);
    expect(JSON.stringify(refreshEvents.map((event) => event.payload))).not.toContain(
      organiser.body.refreshToken,
    );

    const logoutAll = await request(app)
      .post('/auth/logout-all')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(logoutAll.status).toBe(200);
    expect(logoutAll.body.signedOut).toBe(true);
    expect(logoutAll.body.revokedCount).toBeGreaterThanOrEqual(1);
    const logoutAllEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_signed_out' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      logoutAllEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { method?: string }).method === 'all_sessions',
      ),
    ).toBe(true);
    const reuseAfterLogoutAll = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: refresh.body.refreshToken });
    expect(reuseAfterLogoutAll.status).toBe(401);

    resetRateLimits();
    const reLogin = await request(app).post('/auth/login').send({
      email: 'organiser@greencorridor.example',
      password: 'Password123!',
    });
    expect(reLogin.status).toBe(200);
    const logout = await request(app)
      .post('/auth/logout')
      .send({ refreshToken: reLogin.body.refreshToken });
    expect(logout.status).toBe(200);
    expect(logout.body.signedOut).toBe(true);
    const logoutEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_signed_out' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      logoutEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { method?: string }).method === 'refresh_token',
      ),
    ).toBe(true);
    expect(JSON.stringify(logoutEvents.map((event) => event.payload))).not.toContain(
      reLogin.body.refreshToken,
    );
    const reuseAfterLogout = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: reLogin.body.refreshToken });
    expect(reuseAfterLogout.status).toBe(401);

    resetRateLimits();
    const failed = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: 'not-a-real-refresh-token' });
    expect(failed.status).toBe(401);
    const failEvents = await prisma.domainEvent.findMany({
      where: { type: 'auth_token_refresh_failed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    expect(
      failEvents.some(
        (event) =>
          event.payload &&
          (event.payload as { reason?: string; tokenLength?: number }).reason === 'invalid_token' &&
          (event.payload as { tokenLength?: number }).tokenLength === 'not-a-real-refresh-token'.length,
      ),
    ).toBe(true);
    expect(JSON.stringify(failEvents.map((event) => event.payload))).not.toContain(
      'not-a-real-refresh-token',
    );

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const response = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'probe-token' });
      expect([401, 429]).toContain(response.status);
    }
    const limited = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: 'probe-token' });
    expect(limited.status).toBe(429);
    expect(limited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(limited.headers['retry-after']).toBe(
      String(limited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });

  it('returns server-side explainable matches', async () => {
    const blocked = await request(app)
      .get('/matches')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(blocked.status).toBe(403);
    expect(blocked.body.error).toMatch(/Verify your workplace email/i);

    const startPassenger = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ email: 'passenger@greencorridor.example' });
    expect(startPassenger.status).toBe(200);
    const verifyPassenger = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        email: 'passenger@greencorridor.example',
        code: startPassenger.body.mockCode,
      });
    expect(verifyPassenger.status).toBe(200);
    expect(verifyPassenger.body.verified).toBe(true);

    const response = await request(app)
      .get('/matches')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(response.status).toBe(200);
    expect(response.body.matches.length).toBeGreaterThan(0);
    expect(response.body.matches[0].breakdown.worksite).toBe(25);
    expect(response.body.matches[0].isEligible).toBe(true);
    expect(response.body.weightCaps.worksite).toBe(25);

    const candidateId = response.body.matches[0].profile.id as string;
    const detail = await request(app)
      .get(`/matches/${candidateId}`)
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.match.profile.id).toBe(candidateId);
    expect(detail.body.weightCaps.days).toBe(15);

    resetRateLimits();
    for (let i = 0; i < 30; i += 1) {
      const ok = await request(app)
        .get('/matches')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(ok.status).toBe(200);
    }
    const matchLimited = await request(app)
      .get('/matches')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(matchLimited.status).toBe(429);
    expect(matchLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(matchLimited.headers['retry-after']).toBe(
      String(matchLimited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });

  it('creates a circle via migrate then joins, accepts, generates journeys', async () => {
    const migrateInvalid = await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        circles: [{ name: '', days: [1], seats: 3 }],
      });
    expect(migrateInvalid.status).toBe(400);

    const unverifiedOrganiser = await request(app).post('/auth/register').send({
      email: 'draft@greencorridor.example',
      password: 'Password123!',
      firstName: 'Draft',
      initials: 'DR',
      worksiteId,
      homeArea: 'Sparkbrook',
      corridor: 'Sparkbrook to riverside',
      days: [1, 3, 5],
      arrivalMinutes: 510,
      departureMinutes: 1050,
      role: 'driver',
      availableSeats: 2,
    });
    expect(unverifiedOrganiser.status).toBe(201);
    const blockedCreate = await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${unverifiedOrganiser.body.accessToken}`)
      .send({
        circles: [{
          name: 'Should Not Create',
          shiftLabel: 'Early',
          days: [1, 3, 5],
          departureWindow: '07:10-07:25',
          seats: 2,
        }],
      });
    expect(blockedCreate.status).toBe(403);
    expect(blockedCreate.body.error).toMatch(/Verify your workplace email before creating/i);

    const migrated = await request(app)
      .post('/auth/migrate')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        circles: [{
          name: 'Sparkbrook Morning Circle',
          shiftLabel: 'Early',
          days: [1, 3, 5],
          departureWindow: '07:10-07:25',
          seats: 3,
        }],
      });
    expect(migrated.status).toBe(200);
    expect(migrated.body.circlesCreated).toBe(1);
    const createAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(createAudit.status).toBe(200);
    expect(
      (createAudit.body.events as Array<{ type: string; payload?: { reason?: string; via?: string; circlesCreated?: number } }>).some(
        (event) => event.type === 'auth_migrate_failed' && event.payload?.reason === 'invalid_format',
      ),
    ).toBe(true);
    expect(
      (createAudit.body.events as Array<{ type: string; payload?: { via?: string } }>).some(
        (event) => event.type === 'circle_created' && event.payload?.via === 'migrate',
      ),
    ).toBe(true);
    expect(
      (createAudit.body.events as Array<{ type: string; payload?: { circlesCreated?: number } }>).some(
        (event) => event.type === 'auth_migrated' && event.payload?.circlesCreated === 1,
      ),
    ).toBe(true);

    const circles = await request(app)
      .get('/circles')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(circles.status).toBe(200);
    circleId = circles.body.circles[0].id;

    const unverified = await request(app).post('/auth/register').send({
      email: 'unverified@greencorridor.example',
      password: 'Password123!',
      firstName: 'Una',
      initials: 'UN',
      worksiteId,
      homeArea: 'Sparkbrook',
      corridor: 'Sparkbrook to riverside',
      days: [1, 3, 5],
      arrivalMinutes: 520,
      departureMinutes: 1040,
      role: 'passenger',
      availableSeats: 0,
    });
    expect(unverified.status).toBe(201);
    const blockedJoin = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${unverified.body.accessToken}`)
      .set('Idempotency-Key', 'join-unverified')
      .send({ message: 'Should be blocked until verified.' });
    expect(blockedJoin.status).toBe(403);
    expect(blockedJoin.body.error).toMatch(/Verify your workplace email before joining/i);

    const joinKey = 'join-once-1';
    const join1 = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', joinKey)
      .send({ message: 'Same corridor, happy to cost-share fuel later if needed.' });
    expect(join1.status).toBe(201);
    const requestId = join1.body.request.id;

    const join2 = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', joinKey)
      .send({ message: 'Same corridor, happy to cost-share fuel later if needed.' });
    expect(join2.status).toBe(201);
    expect(join2.body.request.id).toBe(requestId);

    const cancelOwn = await request(app)
      .post(`/requests/${requestId}/cancel`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'cancel-request-1')
      .send({});
    expect(cancelOwn.status).toBe(200);
    expect(cancelOwn.body.request.status).toBe('cancelled');

    const cancelNotes = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(cancelNotes.status).toBe(200);
    expect(
      (cancelNotes.body.notifications as Array<{ title: string; type: string }>).some(
        (note) => note.title === 'Join request cancelled' && note.type === 'joinRequest',
      ),
    ).toBe(true);

    const cancelAgain = await request(app)
      .post(`/requests/${requestId}/cancel`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'cancel-request-2')
      .send({});
    expect(cancelAgain.status).toBe(409);

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post(`/requests/${requestId}/cancel`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .set('Idempotency-Key', `cancel-request-probe-${attempt}`)
        .send({});
      expect([409, 429]).toContain(response.status);
    }
    const cancelLimited = await request(app)
      .post(`/requests/${requestId}/cancel`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'cancel-request-probe-overflow')
      .send({});
    expect(cancelLimited.status).toBe(429);
    expect(cancelLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(cancelLimited.headers['retry-after']).toBe(
      String(cancelLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const joinForDecline = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'join-for-decline-1')
      .send({ message: 'Request that will be declined for audit coverage.' });
    expect(joinForDecline.status).toBe(201);
    const declineRequestId = joinForDecline.body.request.id;

    const declined = await request(app)
      .post(`/circles/${circleId}/decline`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'decline-once-1')
      .send({ requestId: declineRequestId });
    expect(declined.status).toBe(200);
    expect(declined.body.request.status).toBe('declined');

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post(`/circles/${circleId}/decline`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `decline-probe-${attempt}`)
        .send({ requestId: declineRequestId });
      expect([409, 429]).toContain(response.status);
    }
    const declineLimited = await request(app)
      .post(`/circles/${circleId}/decline`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'decline-probe-overflow')
      .send({ requestId: declineRequestId });
    expect(declineLimited.status).toBe(429);
    expect(declineLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(declineLimited.headers['retry-after']).toBe(
      String(declineLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const declineAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(declineAudit.status).toBe(200);
    expect(
      (declineAudit.body.events as Array<{ type: string; subjectId: string }>).some(
        (event) => event.type === 'request_declined' && event.subjectId === declineRequestId,
      ),
    ).toBe(true);

    const declineNotes = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(declineNotes.status).toBe(200);
    expect(
      (declineNotes.body.notifications as Array<{ title: string }>).some(
        (note) => note.title === 'Circle request declined',
      ),
    ).toBe(true);

    const joinFresh = await request(app)
      .post(`/circles/${circleId}/join`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'join-fresh-1')
      .send({ message: 'Rejoining after cancelling the earlier request.' });
    expect(joinFresh.status).toBe(201);
    const freshRequestId = joinFresh.body.request.id;

    const passengerUser = await prisma.user.findFirst({
      where: { email: 'passenger@greencorridor.example' },
      include: { profile: true },
    });
    expect(passengerUser?.profile).toBeTruthy();
    await prisma.profile.update({
      where: { id: passengerUser!.profile!.id },
      data: { workplaceVerified: false, verifiedAt: null },
    });
    const blockedJoinee = await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'accept-unverified-joinee')
      .send({ requestId: freshRequestId });
    expect(blockedJoinee.status).toBe(403);
    expect(blockedJoinee.body.error).toMatch(/renew workplace verification before joining/i);

    const passengerReverifyStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ email: 'passenger@greencorridor.example' });
    expect(passengerReverifyStart.status).toBe(200);
    const passengerReverify = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        email: 'passenger@greencorridor.example',
        code: passengerReverifyStart.body.mockCode,
      });
    expect(passengerReverify.status).toBe(200);

    const organiserUser = await prisma.user.findFirst({
      where: { email: 'organiser@greencorridor.example' },
      include: { profile: true },
    });
    expect(organiserUser?.profile).toBeTruthy();
    await prisma.profile.update({
      where: { id: organiserUser!.profile!.id },
      data: { workplaceVerified: false, verifiedAt: null },
    });
    const blockedOrganiser = await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'accept-unverified-organiser')
      .send({ requestId: freshRequestId });
    expect(blockedOrganiser.status).toBe(403);
    expect(blockedOrganiser.body.error).toMatch(/Verify your workplace email before accepting/i);

    const organiserReverifyStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({ email: 'organiser@greencorridor.example' });
    expect(organiserReverifyStart.status).toBe(200);
    const organiserReverify = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${organiserToken}`)
      .send({
        email: 'organiser@greencorridor.example',
        code: organiserReverifyStart.body.mockCode,
      });
    expect(organiserReverify.status).toBe(200);

    const accept = await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'accept-once-1')
      .send({ requestId: freshRequestId });
    expect(accept.status).toBe(200);
    expect(accept.body.request.status).toBe('accepted');

    const acceptAgain = await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'accept-again-1')
      .send({ requestId: freshRequestId });
    expect(acceptAgain.status).toBe(409);

    resetRateLimits();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app)
        .post(`/circles/${circleId}/accept`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `accept-probe-${attempt}`)
        .send({ requestId: freshRequestId });
      expect([409, 429]).toContain(response.status);
    }
    const acceptLimited = await request(app)
      .post(`/circles/${circleId}/accept`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'accept-probe-overflow')
      .send({ requestId: freshRequestId });
    expect(acceptLimited.status).toBe(429);
    expect(acceptLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(acceptLimited.headers['retry-after']).toBe(
      String(acceptLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const catalog = await request(app)
      .get('/jobs/catalog')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(catalog.status).toBe(200);
    expect(catalog.body.allowed).toBe(true);
    expect(catalog.body.jobs.some((job: { id: string }) => job.id === 'generate-journeys')).toBe(
      true,
    );
    expect(
      catalog.body.jobs.some((job: { id: string }) => job.id === 'pause-unverified-memberships'),
    ).toBe(true);

    const passengerForPause = await prisma.user.findFirst({
      where: { email: 'passenger@greencorridor.example' },
      include: { profile: true },
    });
    expect(passengerForPause?.profile).toBeTruthy();
    await prisma.profile.update({
      where: { id: passengerForPause!.profile!.id },
      data: { workplaceVerified: false, verifiedAt: null },
    });
    const pauseJob = await request(app)
      .post('/jobs/pause-unverified-memberships')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(pauseJob.status).toBe(200);
    expect(pauseJob.body.paused).toBeGreaterThanOrEqual(1);
    const pausedMembership = await prisma.circleMembership.findFirst({
      where: { profileId: passengerForPause!.profile!.id, circleId, paused: true },
    });
    expect(pausedMembership).toBeTruthy();
    const resumeVerifyStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ email: 'passenger@greencorridor.example' });
    expect(resumeVerifyStart.status).toBe(200);
    const resumeVerify = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        email: 'passenger@greencorridor.example',
        code: resumeVerifyStart.body.mockCode,
      });
    expect(resumeVerify.status).toBe(200);
    expect(resumeVerify.body.membershipsResumed).toBeGreaterThanOrEqual(1);
    const resumedMembership = await prisma.circleMembership.findFirst({
      where: {
        profileId: passengerForPause!.profile!.id,
        circleId,
        paused: false,
        pauseReason: null,
      },
    });
    expect(resumedMembership).toBeTruthy();

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/jobs/catalog')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(ok.status).toBe(200);
    }
    const jobsCatalogLimited = await request(app)
      .get('/jobs/catalog')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(jobsCatalogLimited.status).toBe(429);
    expect(jobsCatalogLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(jobsCatalogLimited.headers['retry-after']).toBe(
      String(jobsCatalogLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const meetingPoint = await request(app)
      .patch(`/circles/${circleId}`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'meeting-point-trip-card')
      .send({ meetingPointLabel: 'Sparkbrook station forecourt' });
    expect(meetingPoint.status).toBe(200);
    expect(meetingPoint.body.circle.meetingPointLabel).toContain('Sparkbrook');

    const jobs = await request(app)
      .post('/jobs/generate-journeys')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(jobs.status).toBe(200);
    expect(jobs.body.created).toBeGreaterThan(0);

    const generateAudit = await request(app)
      .get('/metrics/audit-events')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(generateAudit.status).toBe(200);
    expect(
      (generateAudit.body.events as Array<{ type: string; subjectId: string }>).some(
        (event) => event.type === 'journeys_generated' && event.subjectId === circleId,
      ),
    ).toBe(true);

    const advanced = await request(app)
      .post('/jobs/advance-confirmation-windows')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(advanced.status).toBe(200);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/jobs/generate-journeys')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect([200, 429]).toContain(response.status);
    }
    const jobLimited = await request(app)
      .post('/jobs/generate-journeys')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(jobLimited.status).toBe(429);
    expect(jobLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(jobLimited.headers['retry-after']).toBe(
      String(jobLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const next = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(next.status).toBe(200);
    expect(next.body.journey).toBeTruthy();
    expect(next.body.journey.tripCard.meetingPointLabel).toContain('Sparkbrook');
    expect(next.body.journey.tripCard.vehicleSummary).toBe('hatchback');
    expect(next.body.journey.tripCard.vehicleColour).toBe('Grey');
    expect(next.body.journey.tripCard.vehicleRegistration).toBe('AB12 CDE');
    expect(next.body.journey.tripCard.vehicleDisplay).toBe('Grey hatchback · AB12 CDE');
    expect(next.body.journey.tripCard.worksiteApproxLatitude).toBe(52.4862);
    expect(next.body.journey.tripCard.worksiteApproxLongitude).toBe(-1.8904);
    expect(next.body.journey.tripCard.departureWindowStartMinutes).toBe(430);
    expect(next.body.journey.tripCard.plannedWorksiteArrivalMinutes).toBe(510);
    expect(next.body.journey.tripCard.plannedPickupLabel).toBeTruthy();
    expect(next.body.journey.tripCard.plannedDestinationLabel).toBe('08:30');
    expect(next.body.journey.tripCard.timingNote).toMatch(/not live traffic ETA/i);
    expect(next.body.journey.tripCard.meetingPointAcknowledgedByMe).toBe(false);
    journeyId = next.body.journey.id;

    const ackPickup = await request(app)
      .post(`/journeys/${journeyId}/acknowledge-meeting-point`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'pickup-ack-1')
      .send({});
    expect(ackPickup.status).toBe(200);
    expect(ackPickup.body.acknowledged).toBe(true);
    expect(ackPickup.body.meetingPointLabel).toContain('Sparkbrook');

    const nextAfterAck = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterAck.status).toBe(200);
    expect(nextAfterAck.body.journey.tripCard.meetingPointAcknowledgedByMe).toBe(true);
    expect(nextAfterAck.body.journey.tripCard.meetingPointAcknowledgedCount).toBeGreaterThanOrEqual(1);

    expect(nextAfterAck.body.journey.tripCard.canSkipToday).toBe(true);

    const organiserSkip = await request(app)
      .post(`/journeys/${journeyId}/skip-today`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'skip-organiser-1')
      .send({});
    expect(organiserSkip.status).toBe(200);
    expect(organiserSkip.body.skipped).toBe(true);
    expect(organiserSkip.body.status).toBe('notTravelling');

    const nextAfterOrganiserSkip = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(nextAfterOrganiserSkip.status).toBe(200);
    expect(nextAfterOrganiserSkip.body.journey.tripCard.skippedTodayByMe).toBe(true);
    expect(nextAfterOrganiserSkip.body.journey.tripCard.skippedTodayCount).toBeGreaterThanOrEqual(1);
    expect(nextAfterOrganiserSkip.body.journey.tripCard.canSkipToday).toBe(false);

    const passengerLate = await request(app)
      .post(`/journeys/${journeyId}/passenger-delayed`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'passenger-delayed-1')
      .send({ minutes: 10 });
    expect(passengerLate.status).toBe(200);
    expect(passengerLate.body.delayed).toBe(true);
    expect(passengerLate.body.passengerDelayMinutes).toBe(10);

    const nextAfterLate = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterLate.status).toBe(200);
    expect(nextAfterLate.body.journey.tripCard.passengerDelayedByMe).toBe(true);
    expect(nextAfterLate.body.journey.tripCard.passengerDelayMinutes).toBe(10);
    expect(nextAfterLate.body.journey.tripCard.canClearPassengerDelayed).toBe(true);

    const passengerWalking = await request(app)
      .post(`/journeys/${journeyId}/walking-to-pickup`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'walking-passenger-1')
      .send({});
    expect(passengerWalking.status).toBe(200);
    expect(passengerWalking.body.walking).toBe(true);
    expect(passengerWalking.body.walkingToPickupAt).toBeTruthy();

    const nextAfterWalking = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterWalking.status).toBe(200);
    expect(nextAfterWalking.body.journey.tripCard.walkingToPickupByMe).toBe(true);
    expect(nextAfterWalking.body.journey.tripCard.walkingToPickupCount).toBeGreaterThanOrEqual(1);
    expect(nextAfterWalking.body.journey.tripCard.canMarkWalkingToPickup).toBe(false);
    expect(nextAfterWalking.body.journey.tripCard.passengerDelayedByMe).toBe(false);
    expect(nextAfterWalking.body.journey.tripCard.canMarkPassengerDelayed).toBe(false);

    const passengerWaiting = await request(app)
      .post(`/journeys/${journeyId}/waiting-at-pickup`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'waiting-passenger-1')
      .send({});
    expect(passengerWaiting.status).toBe(200);
    expect(passengerWaiting.body.waiting).toBe(true);
    expect(passengerWaiting.body.waitingAtPickupAt).toBeTruthy();

    const nextAfterWaiting = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterWaiting.status).toBe(200);
    expect(nextAfterWaiting.body.journey.tripCard.waitingAtPickupByMe).toBe(true);
    expect(nextAfterWaiting.body.journey.tripCard.waitingAtPickupCount).toBeGreaterThanOrEqual(1);
    expect(nextAfterWaiting.body.journey.tripCard.canMarkWaitingAtPickup).toBe(false);
    expect(nextAfterWaiting.body.journey.tripCard.walkingToPickupByMe).toBe(true);
    expect(nextAfterWaiting.body.journey.tripCard.canMarkWalkingToPickup).toBe(false);
    expect(nextAfterWaiting.body.journey.tripCard.passengerDelayedByMe).toBe(false);
    expect(nextAfterWaiting.body.journey.tripCard.canMarkPassengerDelayed).toBe(false);

    const passengerEnrouteDenied = await request(app)
      .post(`/journeys/${journeyId}/depart-for-pickup`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'enroute-passenger-denied')
      .send({});
    expect(passengerEnrouteDenied.status).toBe(403);

    const driverEnroute = await request(app)
      .post(`/journeys/${journeyId}/depart-for-pickup`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'enroute-driver-1')
      .send({});
    expect(driverEnroute.status).toBe(200);
    expect(driverEnroute.body.enRoute).toBe(true);
    expect(driverEnroute.body.driverDepartedForPickupAt).toBeTruthy();

    const nextAfterEnroute = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterEnroute.status).toBe(200);
    expect(nextAfterEnroute.body.journey.tripCard.driverEnRouteToPickup).toBe(true);
    expect(nextAfterEnroute.body.journey.tripCard.progressPhase).toBe('driver_en_route_to_pickup');

    const driverArrived = await request(app)
      .post(`/journeys/${journeyId}/arrive-at-pickup`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'arrived-driver-1')
      .send({});
    expect(driverArrived.status).toBe(200);
    expect(driverArrived.body.arrived).toBe(true);
    expect(driverArrived.body.driverArrivedAtPickupAt).toBeTruthy();

    const nextAfterArrived = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterArrived.status).toBe(200);
    expect(nextAfterArrived.body.journey.tripCard.driverArrivedAtPickup).toBe(true);
    expect(nextAfterArrived.body.journey.tripCard.driverEnRouteToPickup).toBe(false);
    expect(nextAfterArrived.body.journey.tripCard.progressPhase).toBe('driver_at_pickup');

    const driverLooking = await request(app)
      .post(`/journeys/${journeyId}/looking-at-pickup`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'looking-driver-1')
      .send({});
    expect(driverLooking.status).toBe(200);
    expect(driverLooking.body.looking).toBe(true);
    expect(driverLooking.body.driverLookingAtPickupAt).toBeTruthy();

    const nextAfterLooking = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(nextAfterLooking.status).toBe(200);
    expect(nextAfterLooking.body.journey.tripCard.driverLookingAtPickup).toBe(true);
    expect(nextAfterLooking.body.journey.tripCard.canMarkDriverLooking).toBe(false);

    const passengerBoarded = await request(app)
      .post(`/journeys/${journeyId}/boarded`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'boarded-passenger-1')
      .send({});
    expect(passengerBoarded.status).toBe(200);
    expect(passengerBoarded.body.boarded).toBe(true);
    expect(passengerBoarded.body.boardedAt).toBeTruthy();
    expect(passengerBoarded.body.allTravellingBoarded).toBe(true);
    expect(passengerBoarded.body.driverAutoUnderway).toBe(true);
    expect(passengerBoarded.body.driverUnderwayToWorksiteAt).toBeTruthy();

    const nextAfterBoarded = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterBoarded.status).toBe(200);
    expect(nextAfterBoarded.body.journey.tripCard.boardedByMe).toBe(true);
    expect(nextAfterBoarded.body.journey.tripCard.boardedCount).toBeGreaterThanOrEqual(1);
    expect(nextAfterBoarded.body.journey.tripCard.canMarkBoarded).toBe(false);
    expect(nextAfterBoarded.body.journey.tripCard.driverUnderwayToWorksite).toBe(true);
    expect(nextAfterBoarded.body.journey.tripCard.progressPhase).toBe('commute_underway');
    expect(nextAfterBoarded.body.journey.tripCard.progressLabel).toMatch(/underway/i);
    expect(nextAfterBoarded.body.journey.tripCard.timingNote).toMatch(/underway/i);

    const driverUnderway = await request(app)
      .post(`/journeys/${journeyId}/underway-to-worksite`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'underway-driver-1')
      .send({});
    expect(driverUnderway.status).toBe(200);
    expect(driverUnderway.body.underway).toBe(true);
    expect(driverUnderway.body.alreadyMarked).toBe(true);
    expect(driverUnderway.body.driverUnderwayToWorksiteAt).toBeTruthy();

    const nextAfterUnderway = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterUnderway.status).toBe(200);
    expect(nextAfterUnderway.body.journey.tripCard.driverUnderwayToWorksite).toBe(true);
    expect(nextAfterUnderway.body.journey.tripCard.driverArrivedAtPickup).toBe(false);
    expect(nextAfterUnderway.body.journey.tripCard.timingNote).toMatch(/underway/i);

    const driverArrivedWorksite = await request(app)
      .post(`/journeys/${journeyId}/arrive-at-worksite`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'arrived-worksite-driver-1')
      .send({});
    expect(driverArrivedWorksite.status).toBe(200);
    expect(driverArrivedWorksite.body.arrivedAtWorksite).toBe(true);
    expect(driverArrivedWorksite.body.driverArrivedAtWorksiteAt).toBeTruthy();

    const nextAfterWorksite = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(nextAfterWorksite.status).toBe(200);
    expect(nextAfterWorksite.body.journey.tripCard.driverArrivedAtWorksite).toBe(true);
    expect(nextAfterWorksite.body.journey.tripCard.driverUnderwayToWorksite).toBe(false);
    expect(nextAfterWorksite.body.journey.tripCard.progressPhase).toBe('arrived_at_worksite');
    expect(nextAfterWorksite.body.journey.tripCard.progressLabel).toMatch(/arrived at worksite/i);
    expect(nextAfterWorksite.body.journey.tripCard.timingNote).toMatch(/arrival at worksite/i);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/journeys/next')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(ok.status).toBe(200);
    }
    const journeysNextLimited = await request(app)
      .get('/journeys/next')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(journeysNextLimited.status).toBe(429);
    expect(journeysNextLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(journeysNextLimited.headers['retry-after']).toBe(
      String(journeysNextLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    // System jobs record null actorUserId, so they are not in /metrics/audit-events.
    const openedEvents = await prisma.domainEvent.findMany({
      where: { type: 'journey_confirmation_opened' },
    });
    expect(openedEvents.length).toBe(advanced.body.opened);
    if (next.body.journey.state === 'awaitingConfirmation') {
      expect(
        openedEvents.some((event) => event.subjectId === journeyId),
      ).toBe(true);
    }
  });

  it('confirms attendance, cancels, selects backup, and reports reliability + metrics', async () => {
    const passengerUser = await prisma.user.findFirst({
      where: { email: 'passenger@greencorridor.example' },
      include: { profile: true },
    });
    expect(passengerUser?.profile).toBeTruthy();
    await prisma.profile.update({
      where: { id: passengerUser!.profile!.id },
      data: { workplaceVerified: false, verifiedAt: null },
    });
    const blockedConfirm = await request(app)
      .post(`/journeys/${journeyId}/confirm`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'confirm-unverified')
      .send({ status: 'travelling' });
    expect(blockedConfirm.status).toBe(403);
    expect(blockedConfirm.body.error).toMatch(/Verify your workplace email before confirming/i);

    const reverifyStart = await request(app)
      .post('/auth/verify-workplace/start')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ email: 'passenger@greencorridor.example' });
    expect(reverifyStart.status).toBe(200);
    const reverify = await request(app)
      .post('/auth/verify-workplace')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        email: 'passenger@greencorridor.example',
        code: reverifyStart.body.mockCode,
      });
    expect(reverify.status).toBe(200);

    const confirm = await request(app)
      .post(`/journeys/${journeyId}/confirm`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'confirm-once-1')
      .send({ status: 'travelling' });
    expect(confirm.status).toBe(200);
    expect(confirm.body.attendance.status).toBe('travelling');

    const confirmAgain = await request(app)
      .post(`/journeys/${journeyId}/confirm`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'confirm-once-1')
      .send({ status: 'travelling' });
    expect(confirmAgain.status).toBe(200);

    // Add a second driver profile in the circle for backup.
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const backup = await prisma.profile.create({
      data: {
        user: {
          create: {
            email: 'backup@greencorridor.example',
            passwordHash,
          },
        },
        worksite: { connect: { id: worksiteId } },
        firstName: 'Blake',
        initials: 'BL',
        role: 'driver',
        homeArea: 'Sparkbrook',
        corridor: 'Sparkbrook to riverside',
        days: [1, 3, 5],
        arrivalMinutes: 510,
        departureMinutes: 1050,
        availableSeats: 2,
        workplaceVerified: true,
        verifiedAt: new Date(),
      },
    });
    backupDriverProfileId = backup.id;
    await prisma.circleMembership.create({
      data: { circleId, profileId: backup.id, role: 'backupDriver' },
    });

    const cancel = await request(app)
      .post(`/journeys/${journeyId}/cancel`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'cancel-once-1')
      .send({ reason: 'Unexpected early meeting' });
    expect(cancel.status).toBe(200);
    expect(cancel.body.journey.state).toBe('cancelled');
    expect(cancel.body.backupCandidates.length).toBeGreaterThan(0);

    const confirmAfterCancel = await request(app)
      .post(`/journeys/${journeyId}/confirm`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .set('Idempotency-Key', 'confirm-after-cancel')
      .send({ status: 'notTravelling' });
    expect(confirmAfterCancel.status).toBe(409);
    expect(confirmAfterCancel.body.error).toMatch(/Cannot update attendance/);

    const backupSelect = await request(app)
      .post(`/journeys/${journeyId}/backup`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'backup-once-1')
      .send({ driverProfileId: backupDriverProfileId });
    expect(backupSelect.status).toBe(200);
    expect(backupSelect.body.replacement.driverId).toBe(backupDriverProfileId);

    resetRateLimits();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post(`/journeys/${journeyId}/backup`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .set('Idempotency-Key', `backup-probe-${attempt}`)
        .send({});
      expect([400, 429]).toContain(response.status);
    }
    const backupLimited = await request(app)
      .post(`/journeys/${journeyId}/backup`)
      .set('Authorization', `Bearer ${organiserToken}`)
      .set('Idempotency-Key', 'backup-probe-overflow')
      .send({});
    expect(backupLimited.status).toBe(429);
    expect(backupLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(backupLimited.headers['retry-after']).toBe(
      String(backupLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const backupNotes = await request(app)
      .get('/notifications')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(backupNotes.status).toBe(200);
    expect(
      (backupNotes.body.notifications as Array<{ title: string }>).some(
        (note) => note.title === 'Backup journey arranged',
      ),
    ).toBe(true);

    const reliability = await request(app)
      .get('/reliability/me')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(reliability.status).toBe(200);
    expect(reliability.body.reliability.profileId).toBeTruthy();
    expect(Array.isArray(reliability.body.reliability.signals)).toBe(true);
    expect(reliability.body.note).toMatch(/Behavioural journey signals/i);

    resetRateLimits();
    for (let i = 0; i < 30; i += 1) {
      const ok = await request(app)
        .get('/reliability/me')
        .set('Authorization', `Bearer ${passengerToken}`);
      expect(ok.status).toBe(200);
    }
    const reliabilityLimited = await request(app)
      .get('/reliability/me')
      .set('Authorization', `Bearer ${passengerToken}`);
    expect(reliabilityLimited.status).toBe(429);
    expect(reliabilityLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(reliabilityLimited.headers['retry-after']).toBe(
      String(reliabilityLimited.body.retryAfterSeconds),
    );
    resetRateLimits();

    const metrics = await request(app)
      .get('/metrics/efficiency')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(metrics.status).toBe(200);
    expect(metrics.body.metrics.activeCircles).toBeGreaterThan(0);
    expect(metrics.body.metrics.circleFillRate).toBeGreaterThan(0);

    resetRateLimits();
    for (let i = 0; i < 60; i += 1) {
      const ok = await request(app)
        .get('/metrics/efficiency')
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(ok.status).toBe(200);
    }
    const metricsLimited = await request(app)
      .get('/metrics/efficiency')
      .set('Authorization', `Bearer ${organiserToken}`);
    expect(metricsLimited.status).toBe(429);
    expect(metricsLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(metricsLimited.headers['retry-after']).toBe(
      String(metricsLimited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });
});
