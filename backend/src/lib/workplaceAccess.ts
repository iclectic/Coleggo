import { CircleState, MembershipRole, Profile, Workplace } from '@prisma/client';
import { prisma } from './prisma';

export function allowedEmailDomains(workplace: Workplace): string[] {
  const domains = new Set<string>([
    workplace.domain.toLowerCase(),
    ...workplace.allowedDomains.map((domain) => domain.toLowerCase()),
  ]);
  return [...domains];
}

/**
 * Workplace invitation codes gate colleague onboarding. Only Circle organisers
 * (or drivers treated as lead) at the caller's worksite may rotate them.
 */
export async function canRotateWorkplaceInvitation(
  profileId: string,
  worksiteId: string,
): Promise<boolean> {
  const lead = await prisma.circleMembership.findFirst({
    where: {
      profileId,
      role: { in: [MembershipRole.organiser, MembershipRole.driver] },
      circle: {
        worksiteId,
        state: { not: CircleState.archived },
      },
    },
    select: { id: true },
  });
  return Boolean(lead);
}

export function emailMatchesWorkplace(email: string, workplace: Workplace): boolean {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return false;
  return allowedEmailDomains(workplace).includes(domain);
}

export function isVerificationCurrent(
  profile: Pick<Profile, 'workplaceVerified' | 'verifiedAt'>,
  workplace: Pick<Workplace, 'verificationValidDays'>,
  now = new Date(),
): boolean {
  if (!profile.workplaceVerified || !profile.verifiedAt) return false;
  const expiresAt = new Date(profile.verifiedAt);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + workplace.verificationValidDays);
  return expiresAt.getTime() >= now.getTime();
}

export function verificationExpiresAt(
  verifiedAt: Date,
  verificationValidDays: number,
): Date {
  const expiresAt = new Date(verifiedAt);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + verificationValidDays);
  return expiresAt;
}
