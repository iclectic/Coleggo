import { MembershipRole } from '@prisma/client';

export function isLeadRole(role: MembershipRole): boolean {
  return role === MembershipRole.organiser || role === MembershipRole.driver;
}

export function leadRoleCount(
  memberships: Array<{ role: MembershipRole }>,
): number {
  return memberships.filter((membership) => isLeadRole(membership.role)).length;
}

/**
 * Sole lead may leave only when they are the last member (Circle archives).
 * Leaving while other members remain would orphan the Circle without an organiser.
 */
export function canLeaveCircle(
  membership: { role: MembershipRole },
  memberships: Array<{ role: MembershipRole }>,
): boolean {
  if (!isLeadRole(membership.role)) return true;
  if (memberships.length <= 1) return true;
  return leadRoleCount(memberships) > 1;
}

export function assertCanLeaveCircle(
  membership: { role: MembershipRole },
  memberships: Array<{ role: MembershipRole }>,
): void {
  if (!canLeaveCircle(membership, memberships)) {
    throw new Error(
      'You are the only organiser. Transfer organiser responsibility before leaving.',
    );
  }
}

/** Organisers and primary drivers keep their lead role; nominate a passenger instead. */
export function canNominateAsBackup(role: MembershipRole): boolean {
  return !isLeadRole(role);
}

export function assertCanNominateAsBackup(role: MembershipRole): void {
  if (!canNominateAsBackup(role)) {
    throw new Error(
      'Organisers and primary drivers cannot be demoted to backup driver.',
    );
  }
}

/** Any other active member can receive organiser responsibility. */
export function canReceiveOrganiserTransfer(
  actorProfileId: string,
  target: { profileId: string; role: MembershipRole },
): boolean {
  if (target.profileId === actorProfileId) return false;
  return target.role !== MembershipRole.organiser;
}

export function assertCanReceiveOrganiserTransfer(
  actorProfileId: string,
  target: { profileId: string; role: MembershipRole },
): void {
  if (target.profileId === actorProfileId) {
    throw new Error('Choose another member to transfer organiser responsibility to.');
  }
  if (target.role === MembershipRole.organiser) {
    throw new Error('That member is already an organiser.');
  }
}
