import { expireCommuteFeedback } from './expireCommuteFeedback';

describe('expireCommuteFeedback', () => {
  it('deletes feedback updated before the current UTC day and audits', async () => {
    const deletedIds: string[] = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyFeedback: {
        findMany: jest.fn(async () => [
          {
            id: 'fb-1',
            journeyId: 'j1',
            fromProfileId: 'p1',
            aboutProfileId: 'p2',
          },
          {
            id: 'fb-2',
            journeyId: 'j1',
            fromProfileId: 'p1',
            aboutProfileId: 'p3',
          },
        ]),
        deleteMany: jest.fn(async ({ where }: { where: { id: { in: string[] } } }) => {
          deletedIds.push(...where.id.in);
          return { count: where.id.in.length };
        }),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await expireCommuteFeedback(prisma as never, {
      now: new Date('2026-12-16T08:00:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result.expired).toBe(2);
    expect(result.cutoff).toBe('2026-12-16T00:00:00.000Z');
    expect(result.journeyCount).toBe(1);
    expect(deletedIds).toEqual(['fb-1', 'fb-2']);
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_commute_feedback_expired',
        actorUserId: 'actor-1',
        subjectType: 'journey',
        subjectId: 'j1',
        payload: expect.objectContaining({
          expired: 2,
          cutoff: '2026-12-16T00:00:00.000Z',
          journeyIds: ['j1'],
        }),
      }),
    ]);
  });

  it('still records an audit when nothing is stale', async () => {
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyFeedback: {
        findMany: jest.fn(async () => []),
        deleteMany: jest.fn(),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await expireCommuteFeedback(prisma as never, {
      now: new Date('2026-12-16T08:00:00.000Z'),
    });

    expect(result.expired).toBe(0);
    expect(prisma.journeyFeedback.deleteMany).not.toHaveBeenCalled();
    expect(events[0]).toMatchObject({
      type: 'journey_commute_feedback_expired',
      subjectId: 'commute-feedback-expiry',
      payload: expect.objectContaining({ expired: 0 }),
    });
  });
});
