import {
  FEEDBACK_REMINDER_DELAY_MS,
  remindPendingFeedback,
} from './remindPendingFeedback';

jest.mock('../notifyUser', () => ({
  notifyUser: jest.fn(async () => ({ id: 'notif-1' })),
}));

const { notifyUser } = jest.requireMock('../notifyUser') as {
  notifyUser: jest.Mock;
};

describe('remindPendingFeedback', () => {
  beforeEach(() => {
    notifyUser.mockClear();
  });

  it('reminds members with pending peer feedback once after the delay', async () => {
    const updates: Array<{ id: string }> = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => [
          {
            id: 'j1',
            driverArrivedAtWorksiteAt: new Date('2026-12-15T08:00:00.000Z'),
            circle: {
              name: 'Quayside Morning',
              memberships: [
                {
                  profileId: 'p1',
                  profile: { userId: 'user-1', firstName: 'Alex' },
                },
                {
                  profileId: 'p2',
                  profile: { userId: 'user-2', firstName: 'Blair' },
                },
              ],
            },
            feedback: [
              {
                fromProfileId: 'p2',
                aboutProfileId: 'p1',
                updatedAt: new Date('2026-12-15T08:05:00.000Z'),
              },
            ],
          },
        ]),
        update: jest.fn(async ({ where }: { where: { id: string } }) => {
          updates.push({ id: where.id });
          return { id: where.id };
        }),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await remindPendingFeedback(prisma as never, {
      now: new Date('2026-12-15T08:35:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result.journeyCount).toBe(1);
    expect(result.reminded).toBe(1);
    expect(result.delayMs).toBe(FEEDBACK_REMINDER_DELAY_MS);
    expect(updates).toEqual([{ id: 'j1' }]);
    expect(notifyUser).toHaveBeenCalledTimes(1);
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        type: 'feedbackReminder',
        title: 'Share commute feedback',
      }),
    );
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_feedback_reminder_sent',
        actorUserId: 'actor-1',
        subjectId: 'j1',
        payload: expect.objectContaining({ pendingCount: 1 }),
      }),
    ]);
  });

  it('marks the journey reminded when everyone already left feedback', async () => {
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => [
          {
            id: 'j2',
            driverArrivedAtWorksiteAt: new Date('2026-12-15T08:00:00.000Z'),
            circle: {
              name: 'Quayside Morning',
              memberships: [
                {
                  profileId: 'p1',
                  profile: { userId: 'user-1', firstName: 'Alex' },
                },
                {
                  profileId: 'p2',
                  profile: { userId: 'user-2', firstName: 'Blair' },
                },
              ],
            },
            feedback: [
              {
                fromProfileId: 'p1',
                aboutProfileId: 'p2',
                updatedAt: new Date('2026-12-15T08:05:00.000Z'),
              },
              {
                fromProfileId: 'p2',
                aboutProfileId: 'p1',
                updatedAt: new Date('2026-12-15T08:06:00.000Z'),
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

    const result = await remindPendingFeedback(prisma as never, {
      now: new Date('2026-12-15T08:35:00.000Z'),
    });

    expect(result.journeyCount).toBe(1);
    expect(result.reminded).toBe(0);
    expect(notifyUser).not.toHaveBeenCalled();
    expect(prisma.journeyOccurrence.update).toHaveBeenCalled();
  });
});
