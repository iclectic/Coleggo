import { AttendanceStatus } from '@prisma/client';
import { expireSkipSignals } from './expireSkipSignals';

describe('expireSkipSignals', () => {
  it('restores expired skip marks to unsure and audits', async () => {
    const updates: Array<{ id: string; status: AttendanceStatus }> = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      attendance: {
        findMany: jest.fn(async () => [
          {
            id: 'att-1',
            journeyId: 'j1',
            status: AttendanceStatus.notTravelling,
            skippedAt: new Date('2026-12-15T08:00:00.000Z'),
          },
          {
            id: 'att-2',
            journeyId: 'j1',
            status: AttendanceStatus.notTravelling,
            skippedAt: new Date('2026-12-15T09:00:00.000Z'),
          },
        ]),
        update: jest.fn(async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { status: AttendanceStatus; skippedAt: null };
        }) => {
          updates.push({ id: where.id, status: data.status });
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

    const result = await expireSkipSignals(prisma as never, {
      now: new Date('2026-12-16T08:00:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result.expired).toBe(2);
    expect(result.cutoff).toBe('2026-12-16T00:00:00.000Z');
    expect(updates).toEqual([
      { id: 'att-1', status: AttendanceStatus.unsure },
      { id: 'att-2', status: AttendanceStatus.unsure },
    ]);
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_passenger_skip_expired',
        actorUserId: 'actor-1',
        subjectId: 'j1',
        payload: expect.objectContaining({
          expired: 2,
          journeyIds: ['j1'],
        }),
      }),
    ]);
  });
});
