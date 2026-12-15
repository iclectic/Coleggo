import { AttendanceStatus, JourneyState, MembershipRole } from '@prisma/client';
import { tryAutoArriveAtWorksite } from './autoArriveAtWorksite';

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

describe('tryAutoArriveAtWorksite', () => {
  beforeEach(() => {
    notifyUser.mockClear();
    recordEvent.mockClear();
  });

  it('auto-marks driver arrival when every boarded colleague has arrived', async () => {
    const prisma = {
      journeyOccurrence: {
        update: jest.fn(async () => ({
          id: 'j1',
          driverArrivedAtWorksiteAt: new Date('2026-12-15T08:00:00.000Z'),
        })),
      },
    };

    const result = await tryAutoArriveAtWorksite(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverArrivedAtWorksiteAt: null,
      driverUnderwayToWorksiteAt: new Date('2026-12-15T07:30:00.000Z'),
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
          boardedAt: new Date('2026-12-15T07:20:00.000Z'),
          passengerArrivedAtWorksiteAt: new Date('2026-12-15T07:55:00.000Z'),
          status: AttendanceStatus.travelling,
        },
        {
          boardedAt: new Date('2026-12-15T07:21:00.000Z'),
          passengerArrivedAtWorksiteAt: new Date('2026-12-15T07:56:00.000Z'),
          status: AttendanceStatus.travelling,
        },
      ],
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
      now: new Date('2026-12-15T08:00:00.000Z'),
    });

    expect(result.autoArrived).toBe(true);
    expect(result.reason).toBe('all_boarded_arrived_worksite');
    expect(prisma.journeyOccurrence.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'j1' },
        data: expect.objectContaining({
          driverArrivedAtWorksiteAt: new Date('2026-12-15T08:00:00.000Z'),
          driverId: 'driver-1',
        }),
      }),
    );
    expect(recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'journey_arrived_at_worksite',
        payload: expect.objectContaining({
          autoArrived: true,
          reason: 'all_boarded_arrived_worksite',
        }),
      }),
    );
    expect(notifyUser).toHaveBeenCalledTimes(2);
  });

  it('does not auto-mark when a boarded colleague has not arrived', async () => {
    const prisma = {
      journeyOccurrence: {
        update: jest.fn(async () => ({ id: 'j1' })),
      },
    };

    const result = await tryAutoArriveAtWorksite(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverArrivedAtWorksiteAt: null,
      driverUnderwayToWorksiteAt: null,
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
          boardedAt: new Date('2026-12-15T07:20:00.000Z'),
          passengerArrivedAtWorksiteAt: new Date('2026-12-15T07:55:00.000Z'),
          status: AttendanceStatus.travelling,
        },
        {
          boardedAt: new Date('2026-12-15T07:21:00.000Z'),
          passengerArrivedAtWorksiteAt: null,
          status: AttendanceStatus.travelling,
        },
      ],
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
      now: new Date('2026-12-15T08:00:00.000Z'),
    });

    expect(result.autoArrived).toBe(false);
    expect(prisma.journeyOccurrence.update).not.toHaveBeenCalled();
    expect(recordEvent).not.toHaveBeenCalled();
    expect(notifyUser).not.toHaveBeenCalled();
  });

  it('does not auto-mark without an agreed pickup point', async () => {
    const prisma = {
      journeyOccurrence: {
        update: jest.fn(async () => ({ id: 'j1' })),
      },
    };

    const result = await tryAutoArriveAtWorksite(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverArrivedAtWorksiteAt: null,
      driverUnderwayToWorksiteAt: null,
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
          boardedAt: new Date('2026-12-15T07:20:00.000Z'),
          passengerArrivedAtWorksiteAt: new Date('2026-12-15T07:55:00.000Z'),
          status: AttendanceStatus.travelling,
        },
      ],
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
    });

    expect(result.autoArrived).toBe(false);
    expect(prisma.journeyOccurrence.update).not.toHaveBeenCalled();
  });
});
