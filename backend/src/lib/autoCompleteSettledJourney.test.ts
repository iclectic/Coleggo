import { AttendanceStatus, JourneyState, MembershipRole } from '@prisma/client';
import { tryAutoCompleteSettledJourney } from './autoCompleteSettledJourney';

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

describe('tryAutoCompleteSettledJourney', () => {
  beforeEach(() => {
    notifyUser.mockClear();
    recordEvent.mockClear();
  });

  it('auto-completes only when thanks and peer feedback are both settled', async () => {
    const prisma = {
      journeyFeedback: {
        findMany: jest.fn(async () => [
          {
            fromProfileId: 'p1',
            aboutProfileId: 'driver-1',
            updatedAt: new Date('2026-12-15T08:05:00.000Z'),
          },
          {
            fromProfileId: 'driver-1',
            aboutProfileId: 'p1',
            updatedAt: new Date('2026-12-15T08:06:00.000Z'),
          },
        ]),
      },
      attendance: {
        findMany: jest.fn(async () => [
          {
            profileId: 'p1',
            status: AttendanceStatus.travelling,
            thankedDriverAt: new Date('2026-12-15T08:07:00.000Z'),
          },
          {
            profileId: 'driver-1',
            status: AttendanceStatus.travelling,
            thankedDriverAt: null,
          },
        ]),
      },
      journeyOccurrence: {
        update: jest.fn(async () => ({ id: 'j1', state: JourneyState.completed })),
      },
    };

    const result = await tryAutoCompleteSettledJourney(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverArrivedAtWorksiteAt: new Date('2026-12-15T08:00:00.000Z'),
      worksiteId: 'ws-1',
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
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
      now: new Date('2026-12-15T08:10:00.000Z'),
    });

    expect(result.autoCompleted).toBe(true);
    expect(result.reason).toBe('thanks_and_feedback_settled');
    expect(prisma.journeyOccurrence.update).toHaveBeenCalled();
    expect(recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'journey_completed',
        payload: expect.objectContaining({
          autoCompleted: true,
          reason: 'thanks_and_feedback_settled',
        }),
      }),
    );
    expect(notifyUser).toHaveBeenCalledTimes(2);
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        contextRoute: '/journeys/j1',
        title: 'Commute marked complete',
      }),
    );
  });

  it('does not auto-complete when thank-yous are still pending', async () => {
    const prisma = {
      journeyFeedback: {
        findMany: jest.fn(async () => [
          {
            fromProfileId: 'p1',
            aboutProfileId: 'driver-1',
            updatedAt: new Date('2026-12-15T08:05:00.000Z'),
          },
          {
            fromProfileId: 'driver-1',
            aboutProfileId: 'p1',
            updatedAt: new Date('2026-12-15T08:06:00.000Z'),
          },
        ]),
      },
      attendance: {
        findMany: jest.fn(async () => [
          {
            profileId: 'p1',
            status: AttendanceStatus.travelling,
            thankedDriverAt: null,
          },
        ]),
      },
      journeyOccurrence: {
        update: jest.fn(),
      },
    };

    const result = await tryAutoCompleteSettledJourney(prisma as never, {
      journeyId: 'j1',
      state: JourneyState.confirmed,
      driverId: 'driver-1',
      driverArrivedAtWorksiteAt: new Date('2026-12-15T08:00:00.000Z'),
      worksiteId: 'ws-1',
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
      actorUserId: 'actor-1',
      actorProfileId: 'p1',
      now: new Date('2026-12-15T08:10:00.000Z'),
    });

    expect(result.autoCompleted).toBe(false);
    expect(result.allPeerFeedbackSettled).toBe(true);
    expect(result.allEligibleThanked).toBe(false);
    expect(prisma.journeyOccurrence.update).not.toHaveBeenCalled();
  });
});
