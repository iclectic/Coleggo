jest.mock('./notifyUser', () => ({
  notifyUser: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('./prisma', () => ({
  prisma: {
    circleMembership: {
      findMany: jest.fn(),
      update: jest.fn(),
    },
    domainEvent: {
      create: jest.fn(),
    },
  },
}));

import { prisma } from './prisma';
import {
  WORKPLACE_VERIFICATION_LAPSED_PAUSE_REASON,
  resumeMembershipsAfterVerification,
} from './resumeVerifiedMemberships';

describe('resumeMembershipsAfterVerification', () => {
  it('resumes only memberships paused for verification lapse', async () => {
    (prisma.circleMembership.findMany as jest.Mock).mockResolvedValue([
      {
        id: 'm1',
        circleId: 'c1',
        profileId: 'p1',
        circle: { id: 'c1', name: 'Morning Circle' },
      },
    ]);
    (prisma.circleMembership.update as jest.Mock).mockResolvedValue({});
    (prisma.domainEvent.create as jest.Mock).mockResolvedValue({});

    const result = await resumeMembershipsAfterVerification({
      profileId: 'p1',
      userId: 'u1',
    });

    expect(result).toEqual({ resumed: 1 });
    expect(prisma.circleMembership.findMany).toHaveBeenCalledWith({
      where: {
        profileId: 'p1',
        paused: true,
        pauseReason: WORKPLACE_VERIFICATION_LAPSED_PAUSE_REASON,
      },
      include: { circle: { select: { id: true, name: true } } },
    });
    expect(prisma.circleMembership.update).toHaveBeenCalledWith({
      where: { id: 'm1' },
      data: { paused: false, pauseReason: null },
    });
  });
});
