import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { resetRateLimits } from './lib/rateLimit';

const prisma = new PrismaClient();

describe('Worksite profile directory', () => {
  let worksiteId = '';
  let otherWorksiteId = '';
  let token = '';
  let myProfileId = '';
  let colleagueProfileId = '';
  let outsiderProfileId = '';

  beforeAll(async () => {
    resetRateLimits();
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
      prisma.profile.deleteMany(),
      prisma.user.deleteMany(),
      prisma.worksite.deleteMany(),
      prisma.workplace.deleteMany(),
    ]);

    const workplace = await prisma.workplace.create({
      data: {
        name: 'Directory Works',
        slug: 'directory-works',
        domain: 'directory.example',
        worksites: {
          create: [{ name: 'East Gate' }, { name: 'West Gate' }],
        },
      },
      include: { worksites: true },
    });
    worksiteId = workplace.worksites[0].id;
    otherWorksiteId = workplace.worksites[1].id;

    const me = await request(createApp())
      .post('/auth/register')
      .send({
        email: 'alex.directory@directory.example',
        password: 'Password123!',
        firstName: 'Alex',
        initials: 'AL',
        role: 'both',
        worksiteId,
        homeArea: 'East',
        corridor: 'East to gate',
        days: [1, 2, 3, 4, 5],
        arrivalMinutes: 540,
        departureMinutes: 1020,
        availableSeats: 2,
      });
    expect(me.status).toBe(201);
    token = me.body.accessToken;
    myProfileId = me.body.user.profile.id;

    const colleague = await request(createApp())
      .post('/auth/register')
      .send({
        email: 'blake.directory@directory.example',
        password: 'Password123!',
        firstName: 'Blake',
        initials: 'BL',
        role: 'driver',
        worksiteId,
        homeArea: 'East',
        corridor: 'East to gate',
        days: [1, 2, 3, 4, 5],
        arrivalMinutes: 545,
        departureMinutes: 1025,
        availableSeats: 3,
      });
    expect(colleague.status).toBe(201);
    colleagueProfileId = colleague.body.user.profile.id;

    const outsider = await request(createApp())
      .post('/auth/register')
      .send({
        email: 'casey.directory@directory.example',
        password: 'Password123!',
        firstName: 'Casey',
        initials: 'CA',
        role: 'passenger',
        worksiteId: otherWorksiteId,
        homeArea: 'West',
        corridor: 'West to gate',
        days: [1, 2, 3, 4, 5],
        arrivalMinutes: 550,
        departureMinutes: 1030,
        availableSeats: 0,
      });
    expect(outsider.status).toBe(201);
    outsiderProfileId = outsider.body.user.profile.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lists only worksite colleagues and never returns coordinates', async () => {
    const app = createApp();
    const list = await request(app)
      .get('/profiles')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.count).toBe(2);
    const ids = list.body.profiles.map((p: { id: string }) => p.id);
    expect(ids).toEqual(expect.arrayContaining([myProfileId, colleagueProfileId]));
    expect(ids).not.toContain(outsiderProfileId);
    for (const profile of list.body.profiles) {
      expect(profile.approxLatitude).toBeUndefined();
      expect(profile.approxLongitude).toBeUndefined();
      expect(profile.homeArea).toBeTruthy();
      expect(profile.workplaceId).toBeTruthy();
    }

    resetRateLimits();
    for (let i = 0; i < 30; i += 1) {
      const ok = await request(app)
        .get('/profiles')
        .set('Authorization', `Bearer ${token}`);
      expect(ok.status).toBe(200);
    }
    const profilesLimited = await request(app)
      .get('/profiles')
      .set('Authorization', `Bearer ${token}`);
    expect(profilesLimited.status).toBe(429);
    expect(profilesLimited.body.retryAfterSeconds).toBeGreaterThan(0);
    expect(profilesLimited.headers['retry-after']).toBe(
      String(profilesLimited.body.retryAfterSeconds),
    );
    resetRateLimits();
  });

  it('returns a single worksite colleague and rejects other worksites', async () => {
    const app = createApp();
    const ok = await request(app)
      .get(`/profiles/${colleagueProfileId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.profile.id).toBe(colleagueProfileId);
    expect(ok.body.profile.firstName).toBe('Blake');

    const denied = await request(app)
      .get(`/profiles/${outsiderProfileId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(denied.status).toBe(404);
  });
});
