jest.mock('../notifyUser', () => ({
  notifyUser: jest.fn().mockResolvedValue(undefined),
}));

import { pauseUnverifiedMemberships } from './pauseUnverifiedMemberships';

describe('pauseUnverifiedMemberships', () => {
  it('pauses memberships whose workplace verification has lapsed', async () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    const update = jest.fn().mockResolvedValue({});
    const create = jest.fn().mockResolvedValue({});
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'm-current',
        circleId: 'c1',
        profileId: 'p1',
        profile: {
          userId: 'u1',
          workplaceVerified: true,
          verifiedAt: new Date('2026-12-01T00:00:00.000Z'),
          worksite: { workplace: { verificationValidDays: 90 } },
        },
        circle: { id: 'c1', name: 'Morning Circle' },
      },
      {
        id: 'm-lapsed',
        circleId: 'c2',
        profileId: 'p2',
        profile: {
          userId: 'u2',
          workplaceVerified: true,
          verifiedAt: new Date('2025-01-01T00:00:00.000Z'),
          worksite: { workplace: { verificationValidDays: 90 } },
        },
        circle: { id: 'c2', name: 'Evening Circle' },
      },
      {
        id: 'm-never',
        circleId: 'c3',
        profileId: 'p3',
        profile: {
          userId: 'u3',
          workplaceVerified: false,
          verifiedAt: null,
          worksite: { workplace: { verificationValidDays: 90 } },
        },
        circle: { id: 'c3', name: 'Weekend Circle' },
      },
    ]);

    const prisma = {
      circleMembership: { findMany, update },
      domainEvent: { create },
    };

    const result = await pauseUnverifiedMemberships(prisma as never, {
      now,
      actorUserId: 'facilitator',
    });

    expect(result).toEqual({ paused: 2, notified: 2 });
    expect(update).toHaveBeenCalledTimes(2);
    expect(update.mock.calls[0][0].data.pauseReason).toBe(
      'workplace_verification_lapsed',
    );
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls[0][0].data.payload.reason).toBe(
      'workplace_verification_lapsed',
    );
  });
});
