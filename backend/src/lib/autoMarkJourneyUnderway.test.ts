import { AttendanceStatus, JourneyState, MembershipRole } from '@prisma/client';
import { tryAutoMarkJourneyUnderway } from './autoMarkJourneyUnderway';

jest.mock('./notifyUser', () => ({
  notifyUser: jest.fn(async () => ({ id: 'notif-1' })),
}));

jest.mock('./audit', () => ({
  recordEvent: jest.fn(async () => undefined),
}));

const { notifyUser } = jest.requireMock('./notifyUser') as {
  notifyUser: jest.Mock;
};
const { recordEvent } = jest.requireMock('./audit') as {
  recordEvent: jest.Mock;
};

describe('tryAutoMarkJourneyUnderway', () => {
  beforeEach(() => {
    notifyUser.mockClear();
    recordEvent.mockClear();
  });

  it('auto-marks underway when every travelling passenger has boarded', async () => {
    const prisma = {
      journeyOccurrence: {
        update: jest.fn(async () => ({
          id: 'j1',
          driverUnderwayToWorksiteAt: new Date('2026-12-15T07:30:00.000Z'),
        })),
      },
    };

    const result = await tryAutoMarkJourneyUnderway(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverUnderwayToWorksiteAt: null,
      driverArrivedAtWorksiteAt: null,
      driverArrivedAtPickupAt: new Date('2026-12-15T07:15:00.000Z'),
      driverDepartedForPickupAt: new Date('2026-12-15T07:00:00.000Z'),
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      memberships: [
        {
          profileId: 'driver-1',
          paused: false,
          role: MembershipRole.driver,
          profile: { userId: 'user-driver' },
        },
        {
          profileId: 'p1',
          paused: false,
          role: MembershipRole.passenger,
          profile: { userId: 'user-1' },
        },
      ],
      attendances: [
        {
          profileId: 'p1',
          boardedAt: new Date('2026-12-15T07:20:00.000Z'),
          status: AttendanceStatus.travelling,
        },
        {
          profileId: 'p2',
          boardedAt: new Date('2026-12-15T07:21:00.000Z'),
          status: AttendanceStatus.travelling,
        },
        {
          profileId: 'driver-1',
          boardedAt: null,
          status: AttendanceStatus.travelling,
        },
      ],
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
      now: new Date('2026-12-15T07:30:00.000Z'),
    });

    expect(result.autoUnderway).toBe(true);
    expect(result.reason).toBe('all_travelling_boarded');
    expect(prisma.journeyOccurrence.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'j1' },
        data: expect.objectContaining({
          driverUnderwayToWorksiteAt: new Date('2026-12-15T07:30:00.000Z'),
          driverId: 'driver-1',
        }),
      }),
    );
    expect(recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'journey_underway_to_worksite',
        payload: expect.objectContaining({
          autoUnderway: true,
          reason: 'all_travelling_boarded',
        }),
      }),
    );
    expect(notifyUser).toHaveBeenCalledTimes(2);
  });

  it('does not auto-mark when a travelling passenger has not boarded', async () => {
    const prisma = {
      journeyOccurrence: {
        update: jest.fn(async () => ({ id: 'j1' })),
      },
    };

    const result = await tryAutoMarkJourneyUnderway(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverUnderwayToWorksiteAt: null,
      driverArrivedAtWorksiteAt: null,
      driverArrivedAtPickupAt: null,
      driverDepartedForPickupAt: null,
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      memberships: [
        {
          profileId: 'driver-1',
          paused: false,
          role: MembershipRole.driver,
          profile: { userId: 'user-driver' },
        },
        {
          profileId: 'p1',
          paused: false,
          role: MembershipRole.passenger,
          profile: { userId: 'user-1' },
        },
      ],
      attendances: [
        {
          profileId: 'p1',
          boardedAt: new Date('2026-12-15T07:20:00.000Z'),
          status: AttendanceStatus.travelling,
        },
        {
          profileId: 'p2',
          boardedAt: null,
          status: AttendanceStatus.travelling,
        },
      ],
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
      now: new Date('2026-12-15T07:30:00.000Z'),
    });

    expect(result.autoUnderway).toBe(false);
    expect(prisma.journeyOccurrence.update).not.toHaveBeenCalled();
    expect(recordEvent).not.toHaveBeenCalled();
    expect(notifyUser).not.toHaveBeenCalled();
  });

  it('does not auto-mark when the driver has already marked underway', async () => {
    const prisma = {
      journeyOccurrence: {
        update: jest.fn(async () => ({ id: 'j1' })),
      },
    };

    const result = await tryAutoMarkJourneyUnderway(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverUnderwayToWorksiteAt: new Date('2026-12-15T07:25:00.000Z'),
      driverArrivedAtWorksiteAt: null,
      driverArrivedAtPickupAt: new Date('2026-12-15T07:15:00.000Z'),
      driverDepartedForPickupAt: new Date('2026-12-15T07:00:00.000Z'),
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      memberships: [
        {
          profileId: 'p1',
          paused: false,
          role: MembershipRole.passenger,
          profile: { userId: 'user-1' },
        },
      ],
      attendances: [
        {
          profileId: 'p1',
          boardedAt: new Date('2026-12-15T07:20:00.000Z'),
          status: AttendanceStatus.travelling,
        },
      ],
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
    });

    expect(result.autoUnderway).toBe(false);
    expect(prisma.journeyOccurrence.update).not.toHaveBeenCalled();
  });

  it('does not auto-mark without an agreed pickup point', async () => {
    const prisma = {
      journeyOccurrence: {
        update: jest.fn(async () => ({ id: 'j1' })),
      },
    };

    const result = await tryAutoMarkJourneyUnderway(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverUnderwayToWorksiteAt: null,
      driverArrivedAtWorksiteAt: null,
      driverArrivedAtPickupAt: null,
      driverDepartedForPickupAt: null,
      meetingPointLabel: null,
      worksiteName: 'Riverside Gate',
      memberships: [
        {
          profileId: 'p1',
          paused: false,
          role: MembershipRole.passenger,
          profile: { userId: 'user-1' },
        },
      ],
      attendances: [
        {
          profileId: 'p1',
          boardedAt: new Date('2026-12-15T07:20:00.000Z'),
          status: AttendanceStatus.travelling,
        },
      ],
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
    });

    expect(result.autoUnderway).toBe(false);
    expect(prisma.journeyOccurrence.update).not.toHaveBeenCalled();
  });
});
