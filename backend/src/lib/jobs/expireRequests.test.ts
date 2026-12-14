import { RequestStatus } from '@prisma/client';
import { expirePendingRequests } from './expireRequests';

describe('expirePendingRequests', () => {
  it('expires pending rows past TTL via transition and audit event', async () => {
    const now = new Date('2026-12-14T12:00:00.000Z');
    const stale = {
      id: 'req-stale',
      circleId: 'circle-1',
      requesterId: 'user-1',
      status: RequestStatus.pending,
      createdAt: new Date('2026-12-01T12:00:00.000Z'),
    };
    const fresh = {
      id: 'req-fresh',
      circleId: 'circle-1',
      requesterId: 'user-2',
      status: RequestStatus.pending,
      createdAt: new Date('2026-12-13T12:00:00.000Z'),
    };

    const updates: Array<{ id: string; status: RequestStatus }> = [];
    const events: Array<{ type: string; subjectId: string }> = [];

    const prisma = {
      commuteRequest: {
        findMany: jest.fn(async () => [stale]),
        update: jest.fn(async ({ where, data }: {
          where: { id: string };
          data: { status: RequestStatus };
        }) => {
          updates.push({ id: where.id, status: data.status });
          return { ...stale, status: data.status };
        }),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: { type: string; subjectId: string } }) => {
          events.push({ type: data.type, subjectId: data.subjectId });
          return data;
        }),
      },
    };

    const result = await expirePendingRequests(prisma as never, { now });
    expect(result.expired).toBe(1);
    expect(updates).toEqual([{ id: 'req-stale', status: RequestStatus.expired }]);
    expect(events).toEqual([{ type: 'request.expired', subjectId: 'req-stale' }]);
    expect(prisma.commuteRequest.findMany).toHaveBeenCalled();
    expect(fresh.status).toBe(RequestStatus.pending);
  });
});
