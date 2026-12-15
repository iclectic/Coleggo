import { expireDelaySignals } from './expireDelaySignals';

describe('expireDelaySignals', () => {
  it('clears driver and passenger delay marks before the current UTC day', async () => {
    const driverIds: string[] = [];
    const passengerIds: string[] = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => [{ id: 'j1' }]),
        updateMany: jest.fn(async ({
          where,
        }: {
          where: { id: { in: string[] } };
        }) => {
          driverIds.push(...where.id.in);
          return { count: where.id.in.length };
        }),
      },
      attendance: {
        findMany: jest.fn(async () => [
          { id: 'att-1', journeyId: 'j1' },
          { id: 'att-2', journeyId: 'j2' },
        ]),
        updateMany: jest.fn(async ({
          where,
        }: {
          where: { id: { in: string[] } };
        }) => {
          passengerIds.push(...where.id.in);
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

    const result = await expireDelaySignals(prisma as never, {
      now: new Date('2026-12-16T08:00:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result).toEqual({
      expired: 3,
      driverExpired: 1,
      passengerExpired: 2,
      cutoff: '2026-12-16T00:00:00.000Z',
      journeyCount: 2,
    });
    expect(driverIds).toEqual(['j1']);
    expect(passengerIds).toEqual(['att-1', 'att-2']);
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_delay_signal_expired',
        actorUserId: 'actor-1',
        subjectType: 'journey',
        subjectId: 'j1',
        payload: expect.objectContaining({
          expired: 3,
          driverExpired: 1,
          passengerExpired: 2,
          journeyIds: ['j1', 'j2'],
        }),
      }),
    ]);
  });
});
