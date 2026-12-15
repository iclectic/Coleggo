import { CircleState, MembershipRole } from '@prisma/client';
import {
  canManageLegalHolds,
  canRotateWorkplaceInvitation,
  emailMatchesWorkplace,
  isVerificationCurrent,
  isWorksiteCircleLead,
} from './workplaceAccess';

jest.mock('./prisma', () => ({
  prisma: {
    circleMembership: {
      findFirst: jest.fn(),
    },
  },
}));

const { prisma } = jest.requireMock('./prisma') as {
  prisma: {
    circleMembership: {
      findFirst: jest.Mock;
    };
  };
};

const workplace = {
  id: 'w1',
  name: 'Northstar',
  slug: 'northstar',
  domain: 'northstar.example',
  allowedDomains: ['northstar-contractors.example'],
  invitationCode: 'NORTH-PILOT',
  verificationValidDays: 90,
  completedNextJourneyWindowHours: 4,
  completedJourneyArchiveWindowHours: 4,
  createdAt: new Date(),
};

describe('workplaceAccess', () => {
  it('accepts primary and allowlisted domains', () => {
    expect(emailMatchesWorkplace('a@northstar.example', workplace)).toBe(true);
    expect(emailMatchesWorkplace('b@northstar-contractors.example', workplace)).toBe(true);
    expect(emailMatchesWorkplace('c@gmail.com', workplace)).toBe(false);
  });

  it('treats verification as current within the renewal window', () => {
    const verifiedAt = new Date();
    verifiedAt.setUTCDate(verifiedAt.getUTCDate() - 10);
    expect(
      isVerificationCurrent(
        { workplaceVerified: true, verifiedAt },
        workplace,
      ),
    ).toBe(true);
  });

  it('expires verification after the workplace validity window', () => {
    const verifiedAt = new Date();
    verifiedAt.setUTCDate(verifiedAt.getUTCDate() - 120);
    expect(
      isVerificationCurrent(
        { workplaceVerified: true, verifiedAt },
        workplace,
      ),
    ).toBe(false);
  });
});

describe('worksite circle lead checks', () => {
  beforeEach(() => {
    prisma.circleMembership.findFirst.mockReset();
  });

  it('allows organisers or drivers on a non-archived Circle at the worksite', async () => {
    prisma.circleMembership.findFirst.mockResolvedValue({ id: 'membership-1' });
    await expect(isWorksiteCircleLead('profile-1', 'worksite-1')).resolves.toBe(true);
    await expect(canRotateWorkplaceInvitation('profile-1', 'worksite-1')).resolves.toBe(true);
    await expect(canManageLegalHolds('profile-1', 'worksite-1')).resolves.toBe(true);
    expect(prisma.circleMembership.findFirst).toHaveBeenCalledWith({
      where: {
        profileId: 'profile-1',
        role: { in: [MembershipRole.organiser, MembershipRole.driver] },
        circle: {
          worksiteId: 'worksite-1',
          state: { not: CircleState.archived },
        },
      },
      select: { id: true },
    });
  });

  it('refuses passengers with no lead membership', async () => {
    prisma.circleMembership.findFirst.mockResolvedValue(null);
    await expect(isWorksiteCircleLead('profile-2', 'worksite-1')).resolves.toBe(false);
    await expect(canRotateWorkplaceInvitation('profile-2', 'worksite-1')).resolves.toBe(false);
    await expect(canManageLegalHolds('profile-2', 'worksite-1')).resolves.toBe(false);
  });
});
