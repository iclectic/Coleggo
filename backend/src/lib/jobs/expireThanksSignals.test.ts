import { expireThanksSignals } from './expireThanksSignals';

describe('expireThanksSignals', () => {
  it('clears thank-you marks before the current UTC day and audits', async () => {
    const clearedIds: string[] = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      attendance: {
        findMany: jest.fn(async () => [
          {
            id: 'att-1',
            journeyId: 'j1',
            profileId: 'p1',
            thankedDriverAt: new Date('2026-12-15T08:00:00.000Z'),
          },
          {
            id: 'att-2',
            journeyId: 'j1',
            profileId: 'p2',
            thankedDriverAt: new Date('2026-12-15T09:00:00.000Z'),
          },
        ]),
        updateMany: jest.fn(async ({
          where,
        }: {
          where: { id: { in: string[] } };
        }) => {
          clearedIds.push(...where.id.in);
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

    const result = await expireThanksSignals(prisma as never, {
      now: new Date('2026-12-16T08:00:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result.expired).toBe(2);
    expect(result.cutoff).toBe('2026-12-16T00:00:00.000Z');
    expect(result.journeyCount).toBe(1);
    expect(clearedIds).toEqual(['att-1', 'att-2']);
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_passenger_thanked_expired',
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
      attendance: {
        findMany: jest.fn(async () => []),
        updateMany: jest.fn(),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await expireThanksSignals(prisma as never, {
      now: new Date('2026-12-16T08:00:00.000Z'),
    });

    expect(result.expired).toBe(0);
    expect(prisma.attendance.updateMany).not.toHaveBeenCalled();
    expect(events[0]).toMatchObject({
      type: 'journey_passenger_thanked_expired',
      subjectId: 'thanks-signal-expiry',
      payload: expect.objectContaining({ expired: 0 }),
    });
  });
});
