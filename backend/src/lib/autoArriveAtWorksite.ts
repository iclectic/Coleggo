import {
  JourneyState,
  MembershipRole,
  NotificationPriority,
  NotificationType,
  type PrismaClient,
} from '@prisma/client';
import { recordEvent } from './audit';
import { areAllBoardedArrivedAtWorksite } from './journeyTripCard';
import { notifyUser } from './notifyUser';

type MembershipRow = {
  profileId: string;
  paused: boolean;
  role: MembershipRole;
  profile: { userId: string };
};

type AttendanceRow = {
  boardedAt?: Date | string | null;
  passengerArrivedAtWorksiteAt?: Date | string | null;
  status?: string | null;
};

/**
 * When every boarded colleague has marked worksite arrival and the driver has
 * not, mark driver arrival automatically. Manual passenger signals only; not live GPS.
 */
export async function tryAutoArriveAtWorksite(
  prisma: PrismaClient,
  input: {
    journeyId: string;
    state: JourneyState;
    driverId: string | null;
    driverArrivedAtWorksiteAt: Date | string | null;
    driverUnderwayToWorksiteAt: Date | string | null;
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
  autoArrived: boolean;
  arrivedAt: Date | null;
  reason: 'all_boarded_arrived_worksite' | null;
}> {
  const now = input.now ?? new Date();
  const openForAutoArrive =
    input.state === JourneyState.scheduled
    || input.state === JourneyState.awaitingConfirmation
    || input.state === JourneyState.confirmed;
  if (
    !openForAutoArrive
    || input.driverArrivedAtWorksiteAt
    || !input.meetingPointLabel?.trim()
  ) {
    return { autoArrived: false, arrivedAt: null, reason: null };
  }
  if (!areAllBoardedArrivedAtWorksite(input.attendances)) {
    return { autoArrived: false, arrivedAt: null, reason: null };
  }

  const leadMembership = input.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver,
  );
  const driverProfileId =
    input.driverId ?? leadMembership?.profileId ?? input.actorProfileId;
  const arrivedAt = now;

  await prisma.journeyOccurrence.update({
    where: { id: input.journeyId },
    data: {
      driverArrivedAtWorksiteAt: arrivedAt,
      driverUnderwayToWorksiteAt:
        input.driverUnderwayToWorksiteAt
          ? new Date(input.driverUnderwayToWorksiteAt)
          : arrivedAt,
      driverArrivedAtPickupAt:
        input.driverArrivedAtPickupAt
          ? new Date(input.driverArrivedAtPickupAt)
          : arrivedAt,
      driverDepartedForPickupAt:
        input.driverDepartedForPickupAt
          ? new Date(input.driverDepartedForPickupAt)
          : arrivedAt,
      driverId: input.driverId ?? driverProfileId,
    },
  });

  await recordEvent({
    type: 'journey_arrived_at_worksite',
    actorUserId: input.actorUserId ?? null,
    subjectType: 'journey',
    subjectId: input.journeyId,
    payload: {
      meetingPointLabel: input.meetingPointLabel.trim(),
      worksiteName: input.worksiteName,
      driverProfileId,
      driverArrivedAtWorksiteAt: arrivedAt.toISOString(),
      autoArrived: true,
      reason: 'all_boarded_arrived_worksite',
    },
  });

  for (const member of input.memberships) {
    if (member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Arrived at worksite',
      body:
        `All boarded colleagues marked arrival at ${input.worksiteName}, `
        + 'so this commute was marked arrived at worksite. '
        + 'Share brief commute feedback when ready. '
        + 'This is a manual signal, not live GPS confirmation.',
      priority: NotificationPriority.actionRequired,
    });
  }

  return {
    autoArrived: true,
    arrivedAt,
    reason: 'all_boarded_arrived_worksite',
  };
}
