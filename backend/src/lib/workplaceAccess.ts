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
 * Circle organisers (or drivers treated as lead) at a worksite may rotate
 * invitation codes and manage legal holds for that workplace corridor.
 */
export async function isWorksiteCircleLead(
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

/** Workplace invitation codes gate colleague onboarding. */
export async function canRotateWorkplaceInvitation(
  profileId: string,
  worksiteId: string,
): Promise<boolean> {
  return isWorksiteCircleLead(profileId, worksiteId);
}

/** Legal holds pause deletion and retention; only worksite leads may place or release them. */
export async function canManageLegalHolds(
  profileId: string,
  worksiteId: string,
): Promise<boolean> {
  return isWorksiteCircleLead(profileId, worksiteId);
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

/** Discovery trust: current workplace verification is required before colleague matching. */
export const WORKPLACE_VERIFICATION_REQUIRED_MESSAGE =
  'Verify your workplace email before discovering colleagues.';

/** Membership trust: current workplace verification is required before Circle join requests. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_JOIN_MESSAGE =
  'Verify your workplace email before joining a Circle.';

/** Organiser trust: current workplace verification is required before creating Circles. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_CREATE_MESSAGE =
  'Verify your workplace email before creating a Circle.';

/** Invitation trust: current workplace verification is required before rotating invite codes. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_INVITE_MESSAGE =
  'Verify your workplace email before rotating the invitation code.';

/** Messaging trust: current workplace verification is required before Circle messages. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_MESSAGE_MESSAGE =
  'Verify your workplace email before messaging colleagues.';

/** Accept trust: organisers must be verified before admitting colleagues. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_ACCEPT_MESSAGE =
  'Verify your workplace email before accepting Circle join requests.';

/** Accept trust: joiners must still be verified when an organiser accepts. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_JOINEE_MESSAGE =
  'This colleague must renew workplace verification before joining.';

/** Journey trust: current workplace verification is required before confirming attendance. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_MESSAGE =
  'Verify your workplace email before confirming a journey.';

/** Journey trust: backup drivers must be currently workplace-verified. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_BACKUP_MESSAGE =
  'Choose a workplace-verified backup driver.';

/** Pickup trust: current workplace verification is required before acknowledging a meeting point. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_PICKUP_MESSAGE =
  'Verify your workplace email before acknowledging the pickup point.';

/** En-route trust: current workplace verification is required before signalling departure for pickup. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_ENROUTE_MESSAGE =
  'Verify your workplace email before marking that you are heading to pickup.';

/** Arrived trust: current workplace verification is required before signalling arrival at pickup. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_ARRIVED_MESSAGE =
  'Verify your workplace email before marking that you have arrived at pickup.';

/** Last-call trust: current workplace verification is required before signalling last call at pickup. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_LAST_CALL_MESSAGE =
  'Verify your workplace email before sending a last-call signal at pickup.';

/** Ready-to-board trust: current workplace verification is required before signalling ready for boarding. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_READY_BOARD_MESSAGE =
  'Verify your workplace email before marking that you are ready for boarding at pickup.';

/** Looking-at-pickup trust: current workplace verification is required before signalling looking for a passenger. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_LOOKING_PICKUP_MESSAGE =
  'Verify your workplace email before marking that you are looking for a passenger at pickup.';

/** Underway trust: current workplace verification is required before signalling the shared commute to worksite. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_UNDERWAY_MESSAGE =
  'Verify your workplace email before marking that the commute to worksite is underway.';

/** Worksite arrival trust: current workplace verification is required before signalling arrival at worksite. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_WORKSITE_ARRIVED_MESSAGE =
  'Verify your workplace email before marking that you have arrived at worksite.';

/** Journey complete trust: current workplace verification is required before marking a commute complete. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_COMPLETE_MESSAGE =
  'Verify your workplace email before marking this commute complete.';

/** Passenger thanks trust: current workplace verification is required before thanking the driver. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_THANKS_MESSAGE =
  'Verify your workplace email before thanking the driver.';

/** Passenger worksite arrival trust: current workplace verification is required before signalling passenger arrival. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_WORKSITE_MESSAGE =
  'Verify your workplace email before marking that you have arrived at worksite.';

/** Waiting-at-pickup trust: current workplace verification is required before signalling readiness at pickup. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_WAITING_PICKUP_MESSAGE =
  'Verify your workplace email before marking that you are waiting at pickup.';

/** Journey location share trust: current workplace verification is required before sharing approximate location. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_LOCATION_SHARE_MESSAGE =
  'Verify your workplace email before sharing your approximate location on this journey.';

/** Spotted-vehicle trust: current workplace verification is required before signalling vehicle recognition. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_SPOTTED_VEHICLE_MESSAGE =
  'Verify your workplace email before marking that you can see the vehicle at pickup.';

/** Walking-to-pickup trust: current workplace verification is required before signalling on the way to pickup. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_WALKING_PICKUP_MESSAGE =
  'Verify your workplace email before marking that you are on the way to pickup.';

/** Boarded trust: current workplace verification is required before signalling that you have boarded. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_BOARDED_MESSAGE =
  'Verify your workplace email before marking that you have boarded.';

/** Driver-delayed trust: current workplace verification is required before signalling a running-late estimate. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_DELAYED_MESSAGE =
  'Verify your workplace email before marking that you are running late.';

/** Passenger-delayed trust: current workplace verification is required before signalling late-to-pickup. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_DELAYED_MESSAGE =
  'Verify your workplace email before marking that you are running late to pickup.';

/** Passenger-skip trust: current workplace verification is required before skipping today's pickup. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_SKIP_MESSAGE =
  'Verify your workplace email before marking that you cannot make this pickup.';

/** Commute feedback trust: current workplace verification is required before leaving peer commute feedback. */
export const WORKPLACE_VERIFICATION_REQUIRED_FOR_FEEDBACK_MESSAGE =
  'Verify your workplace email before leaving commute feedback.';
