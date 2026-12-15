import {
  JourneyState,
  MembershipRole,
  NotificationPriority,
  NotificationType,
  type PrismaClient,
} from '@prisma/client';
import { recordEvent } from './audit';
import { areAllTravellingPassengersBoarded } from './journeyTripCard';
import { notifyUser } from './notifyUser';

type MembershipRow = {
  profileId: string;
  paused: boolean;
  role: MembershipRole;
  profile: { userId: string };
};

type AttendanceRow = {
  profileId?: string | null;
  boardedAt?: Date | string | null;
  status?: string | null;
};

/**
 * When every travelling passenger has boarded and the driver has not marked
 * underway, mark the commute underway automatically. Manual boarded signals
 * only; not live GPS or seat sensors.
 */
export async function tryAutoMarkJourneyUnderway(
  prisma: PrismaClient,
  input: {
    journeyId: string;
    state: JourneyState;
    driverId: string | null;
    driverUnderwayToWorksiteAt: Date | string | null;
    driverArrivedAtWorksiteAt: Date | string | null;
    driverArrivedAtPickupAt: Date | string | null;
    driverDepartedForPickupAt: Date | string | null;
    meetingPointLabel: string | null;
    worksiteName: string;
    memberships: MembershipRow[];
    attendances: AttendanceRow[];
    actorUserId?: string | null;
    actorProfileId: string;
    now?: Date;
  },
): Promise<{
  autoUnderway: boolean;
  underwayAt: Date | null;
  reason: 'all_travelling_boarded' | null;
}> {
  const now = input.now ?? new Date();
  const openForAutoUnderway =
    input.state === JourneyState.scheduled
    || input.state === JourneyState.awaitingConfirmation
    || input.state === JourneyState.confirmed;
  if (
    !openForAutoUnderway
    || input.driverUnderwayToWorksiteAt
    || input.driverArrivedAtWorksiteAt
    || !input.meetingPointLabel?.trim()
  ) {
    return { autoUnderway: false, underwayAt: null, reason: null };
  }

  const leadMembership = input.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver,
  );
  const driverProfileId =
    input.driverId ?? leadMembership?.profileId ?? input.actorProfileId;
  if (
    !areAllTravellingPassengersBoarded({
      driverProfileId,
      attendances: input.attendances,
    })
  ) {
    return { autoUnderway: false, underwayAt: null, reason: null };
  }
  const underwayAt = now;

  await prisma.journeyOccurrence.update({
    where: { id: input.journeyId },
    data: {
      driverUnderwayToWorksiteAt: underwayAt,
      driverArrivedAtPickupAt:
        input.driverArrivedAtPickupAt
          ? new Date(input.driverArrivedAtPickupAt)
          : underwayAt,
      driverDepartedForPickupAt:
        input.driverDepartedForPickupAt
          ? new Date(input.driverDepartedForPickupAt)
          : underwayAt,
      driverId: input.driverId ?? driverProfileId,
    },
  });

  await recordEvent({
    type: 'journey_underway_to_worksite',
    actorUserId: input.actorUserId ?? null,
    subjectType: 'journey',
    subjectId: input.journeyId,
    payload: {
      meetingPointLabel: input.meetingPointLabel.trim(),
      worksiteName: input.worksiteName,
      driverProfileId,
      driverUnderwayToWorksiteAt: underwayAt.toISOString(),
      autoUnderway: true,
      reason: 'all_travelling_boarded',
    },
  });

  for (const member of input.memberships) {
    if (member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Commute underway',
      body:
        `All travelling colleagues have boarded at ${input.meetingPointLabel.trim()}, `
        + `so this commute was marked underway toward ${input.worksiteName}. `
        + 'Planned arrival is still the Circle timetable, not live traffic ETA.',
      priority: NotificationPriority.actionRequired,
    });
  }

  return {
    autoUnderway: true,
    underwayAt,
    reason: 'all_travelling_boarded',
  };
}
