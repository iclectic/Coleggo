import { AttendanceStatus, JourneyState } from '@prisma/client';
import {
  THANKS_REMINDER_DELAY_MS,
  remindPendingThanks,
} from './remindPendingThanks';

jest.mock('../notifyUser', () => ({
  notifyUser: jest.fn(async () => ({ id: 'notif-1' })),
}));

const { notifyUser } = jest.requireMock('../notifyUser') as {
  notifyUser: jest.Mock;
};

describe('remindPendingThanks', () => {
  beforeEach(() => {
    notifyUser.mockClear();
  });

  it('reminds eligible passengers once after the delay and audits', async () => {
    const updates: Array<{ id: string; thanksReminderSentAt: Date }> = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => [
          {
            id: 'j1',
            driverId: 'driver-1',
            driverMarkedCompleteAt: new Date('2026-12-15T08:00:00.000Z'),
            circle: {
              name: 'Quayside Morning',
              memberships: [
                {
                  profileId: 'driver-1',
                  profile: { userId: 'user-driver', firstName: 'Dana' },
                },
                {
                  profileId: 'p1',
                  profile: { userId: 'user-1', firstName: 'Alex' },
                },
                {
                  profileId: 'p2',
                  profile: { userId: 'user-2', firstName: 'Blair' },
                },
                {
                  profileId: 'p3',
                  profile: { userId: 'user-3', firstName: 'Casey' },
                },
              ],
            },
            attendances: [
              {
                profileId: 'p1',
                status: AttendanceStatus.travelling,
                thankedDriverAt: null,
              },
              {
                profileId: 'p2',
                status: AttendanceStatus.travelling,
                thankedDriverAt: new Date('2026-12-15T08:05:00.000Z'),
              },
              {
                profileId: 'p3',
                status: AttendanceStatus.notTravelling,
                thankedDriverAt: null,
              },
            ],
          },
        ]),
        update: jest.fn(async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { thanksReminderSentAt: Date };
        }) => {
          updates.push({ id: where.id, thanksReminderSentAt: data.thanksReminderSentAt });
          return { id: where.id, ...data };
        }),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await remindPendingThanks(prisma as never, {
      now: new Date('2026-12-15T08:35:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result.journeyCount).toBe(1);
    expect(result.reminded).toBe(1);
    expect(result.delayMs).toBe(THANKS_REMINDER_DELAY_MS);
    expect(updates).toHaveLength(1);
    expect(updates[0]?.id).toBe('j1');
    expect(notifyUser).toHaveBeenCalledTimes(1);
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        type: 'thanksReminder',
        title: 'Thank the driver when ready',
      }),
    );
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_thanks_reminder_sent',
        actorUserId: 'actor-1',
        subjectId: 'j1',
        payload: expect.objectContaining({
          pendingCount: 1,
        }),
      }),
    ]);
  });

  it('marks the journey reminded even when nobody is pending', async () => {
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => [
          {
            id: 'j2',
            driverId: 'driver-1',
            driverMarkedCompleteAt: new Date('2026-12-15T08:00:00.000Z'),
            circle: {
              name: 'Quayside Morning',
              memberships: [
                {
                  profileId: 'p1',
                  profile: { userId: 'user-1', firstName: 'Alex' },
                },
              ],
            },
            attendances: [
              {
                profileId: 'p1',
                status: AttendanceStatus.travelling,
                thankedDriverAt: new Date('2026-12-15T08:05:00.000Z'),
              },
            ],
          },
        ]),
        update: jest.fn(async () => ({ id: 'j2' })),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => data),
      },
    };

    const result = await remindPendingThanks(prisma as never, {
      now: new Date('2026-12-15T08:35:00.000Z'),
    });

    expect(result.journeyCount).toBe(1);
    expect(result.reminded).toBe(0);
    expect(notifyUser).not.toHaveBeenCalled();
    expect(prisma.journeyOccurrence.update).toHaveBeenCalled();
  });
});
