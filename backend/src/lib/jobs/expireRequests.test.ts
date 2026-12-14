import { RequestStatus } from '@prisma/client';
import { expirePendingRequests } from './expireRequests';

jest.mock('../notifyUser', () => ({
  notifyUser: jest.fn(async () => ({ id: 'notif-1' })),
}));

import { notifyUser } from '../notifyUser';

describe('expirePendingRequests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('expires pending rows past TTL via transition, audit, and requester notify', async () => {
    const now = new Date('2026-12-14T12:00:00.000Z');
    const stale = {
      id: 'req-stale',
      circleId: 'circle-1',
      requesterId: 'user-1',
      status: RequestStatus.pending,
      createdAt: new Date('2026-12-01T12:00:00.000Z'),
      circle: { name: 'Sparkbrook Morning Circle' },
    };
    const fresh = {
      id: 'req-fresh',
      circleId: 'circle-1',
      requesterId: 'user-2',
      status: RequestStatus.pending,
      createdAt: new Date('2026-12-13T12:00:00.000Z'),
    };

    const updates: Array<{ id: string; status: RequestStatus }> = [];
    const events: Array<{ type: string; subjectId: string; actorUserId: string | null }> = [];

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
        create: jest.fn(async ({ data }: {
          data: { type: string; subjectId: string; actorUserId: string | null };
        }) => {
          events.push({
            type: data.type,
            subjectId: data.subjectId,
            actorUserId: data.actorUserId,
          });
          return data;
        }),
      },
    };

    const result = await expirePendingRequests(prisma as never, {
      now,
      actorUserId: 'user-facilitator',
    });
    expect(result.expired).toBe(1);
    expect(result.notified).toBe(1);
    expect(updates).toEqual([{ id: 'req-stale', status: RequestStatus.expired }]);
    expect(events).toEqual([
      {
        type: 'request_expired',
        subjectId: 'req-stale',
        actorUserId: 'user-facilitator',
      },
    ]);
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        title: 'Circle request expired',
      }),
    );
    expect(prisma.commuteRequest.findMany).toHaveBeenCalled();
    expect(fresh.status).toBe(RequestStatus.pending);
  });
});
