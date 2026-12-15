import {
  JourneyState,
  MembershipRole,
  NotificationPriority,
  NotificationType,
  type PrismaClient,
} from '@prisma/client';
import { areAllPeerFeedbackSettled } from './commuteFeedback';
import { assertTransition } from './journeyStates';
import { areAllEligiblePassengersThanked } from './journeyTripCard';
import { notifyUser } from './notifyUser';
import { recordEvent } from './audit';
import { completedTripContextRoute } from './tripDeepLink';

type MembershipRow = {
  profileId: string;
  paused: boolean;
  role: MembershipRole;
  profile: { userId: string };
};

/**
 * When peer feedback and thank-yous are both settled after worksite arrival,
 * mark the commute complete automatically.
 */
export async function tryAutoCompleteSettledJourney(
  prisma: PrismaClient,
  input: {
    journeyId: string;
    state: JourneyState;
    driverId: string | null;
    driverArrivedAtWorksiteAt: Date | string | null;
    worksiteId: string;
    memberships: MembershipRow[];
    actorUserId?: string | null;
    actorProfileId: string;
    now?: Date;
  },
): Promise<{
  autoCompleted: boolean;
  completedAt: Date | null;
  allPeerFeedbackSettled: boolean;
  allEligibleThanked: boolean;
  reason: 'thanks_and_feedback_settled' | null;
}> {
  const now = input.now ?? new Date();
  const openForAutoComplete =
    input.state === JourneyState.scheduled
    || input.state === JourneyState.awaitingConfirmation
    || input.state === JourneyState.confirmed;
  if (!openForAutoComplete || !input.driverArrivedAtWorksiteAt) {
    return {
      autoCompleted: false,
      completedAt: null,
      allPeerFeedbackSettled: false,
      allEligibleThanked: false,
      reason: null,
    };
  }

  const leadMembership = input.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver,
  );
  const driverProfileId = input.driverId ?? leadMembership?.profileId ?? null;

  const [allFeedback, thanksAttendances] = await Promise.all([
    prisma.journeyFeedback.findMany({
      where: { journeyId: input.journeyId },
      select: {
        fromProfileId: true,
        aboutProfileId: true,
        updatedAt: true,
      },
    }),
    prisma.attendance.findMany({
      where: { journeyId: input.journeyId },
      select: {
        profileId: true,
        status: true,
        thankedDriverAt: true,
      },
    }),
  ]);

  const allPeerFeedbackSettled = areAllPeerFeedbackSettled({
    memberships: input.memberships,
    feedback: allFeedback,
    now,
  });
  const allEligibleThanked = areAllEligiblePassengersThanked({
    driverProfileId,
    memberships: input.memberships,
    attendances: thanksAttendances,
    driverArrivedAtWorksiteAt: input.driverArrivedAtWorksiteAt,
    now,
  });

  if (!allPeerFeedbackSettled || !allEligibleThanked) {
    return {
      autoCompleted: false,
      completedAt: null,
      allPeerFeedbackSettled,
      allEligibleThanked,
      reason: null,
    };
  }

  let fromState = input.state;
  if (
    fromState === JourneyState.scheduled
    || fromState === JourneyState.awaitingConfirmation
  ) {
    assertTransition(fromState, JourneyState.confirmed);
    fromState = JourneyState.confirmed;
  }
  assertTransition(fromState, JourneyState.completed);

  const completedAt = now;
  await prisma.journeyOccurrence.update({
    where: { id: input.journeyId },
    data: {
      state: JourneyState.completed,
      driverMarkedCompleteAt: completedAt,
      driverId: input.driverId ?? driverProfileId ?? input.actorProfileId,
    },
  });
  await recordEvent({
    type: 'journey_completed',
    actorUserId: input.actorUserId ?? null,
    subjectType: 'journey',
    subjectId: input.journeyId,
    payload: {
      worksiteId: input.worksiteId,
      driverProfileId: input.driverId ?? driverProfileId ?? input.actorProfileId,
      completedAt: completedAt.toISOString(),
      previousState: input.state,
      autoCompleted: true,
      reason: 'thanks_and_feedback_settled',
    },
  });

  for (const member of input.memberships) {
    if (member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Commute marked complete',
      body:
        'Thanks and peer feedback are complete, so this commute was marked complete. '
        + 'This is a manual signal, not live GPS confirmation.',
      priority: NotificationPriority.normal,
      contextRoute: completedTripContextRoute(input.journeyId),
    });
  }

  return {
    autoCompleted: true,
    completedAt,
    allPeerFeedbackSettled: true,
    allEligibleThanked: true,
    reason: 'thanks_and_feedback_settled',
  };
}
