import { LegalHoldScope } from '@prisma/client';
import { applyRetention } from './applyRetention';

describe('applyRetention audit', () => {
  it('records retention_applied even when a global hold skips purges', async () => {
    const events: Array<{ type: string; actorUserId: string | null }> = [];
    const prisma = {
      legalHold: {
        findMany: jest.fn(async () => []),
        findFirst: jest.fn(async () => ({
          id: 'hold-global',
          scope: LegalHoldScope.global,
          active: true,
        })),
      },
      domainEvent: {
        create: jest.fn(async ({
          data,
        }: {
          data: { type: string; actorUserId: string | null };
        }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await applyRetention(prisma as never, {
      actorUserId: 'user-facilitator',
    });
    expect(result.skippedDueToGlobalHold).toBe(true);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: 'retention_applied',
      actorUserId: 'user-facilitator',
    });
  });
});
