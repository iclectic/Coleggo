import {
  DomainEventSubjectType,
  DomainEventType,
  JourneyState,
  NotificationPriority,
  NotificationType,
  type PrismaClient,
} from '@prisma/client';
import { buildCommuteFeedbackTargets } from '../commuteFeedback';
import { notifyUser } from '../notifyUser';

/** Minutes after worksite arrival before reminding members with pending peer feedback. */
export const FEEDBACK_REMINDER_DELAY_MINUTES = 30;

/** Milliseconds after worksite arrival before reminding members with pending peer feedback. */
export const FEEDBACK_REMINDER_DELAY_MS = FEEDBACK_REMINDER_DELAY_MINUTES * 60 * 1000;

const OPEN_STATES: JourneyState[] = [
  JourneyState.scheduled,
  JourneyState.awaitingConfirmation,
  JourneyState.confirmed,
];

/**
 * Remind active members who still have pending peer feedback after worksite arrival.
 * One reminder per journey; skips completed commutes where feedback is closed.
 */
export async function remindPendingFeedback(
  prisma: PrismaClient,
  options?: {
    now?: Date;
    delayMs?: number;
    actorUserId?: string | null;
  },
) {
  const now = options?.now ?? new Date();
  const delayMs = options?.delayMs ?? FEEDBACK_REMINDER_DELAY_MS;
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = new Date(now.getTime() - delayMs);

  const candidates = await prisma.journeyOccurrence.findMany({
    where: {
      state: { in: OPEN_STATES },
      driverArrivedAtWorksiteAt: { not: null, lte: cutoff },
      feedbackReminderSentAt: null,
    },
    select: {
      id: true,
      driverArrivedAtWorksiteAt: true,
      circle: {
        select: {
          name: true,
          memberships: {
            where: { paused: false },
            select: {
              profileId: true,
              profile: { select: { userId: true, firstName: true } },
            },
          },
        },
      },
      feedback: {
        select: {
          fromProfileId: true,
          aboutProfileId: true,
          updatedAt: true,
        },
      },
    },
  });

  let journeyCount = 0;
  let reminded = 0;
  const journeyIds: string[] = [];

  for (const journey of candidates) {
    const members = journey.circle.memberships.map((member) => ({
      profileId: member.profileId,
      firstName: member.profile.firstName?.trim() || 'Colleague',
      userId: member.profile.userId,
    }));
    const pendingRecipients: Array<{ userId: string; pendingCount: number }> = [];

    for (const member of members) {
      const myRows = journey.feedback.filter(
        (row) => row.fromProfileId === member.profileId,
      );
      const targets = buildCommuteFeedbackTargets({
        currentProfileId: member.profileId,
        members: members.map((item) => ({
          profileId: item.profileId,
          firstName: item.firstName,
        })),
        submittedAboutIds: myRows.map((row) => row.aboutProfileId),
        submittedAtByProfileId: Object.fromEntries(
          myRows.map((row) => [row.aboutProfileId, row.updatedAt]),
        ),
        now,
      });
      const pendingCount = targets.filter((target) => !target.alreadySubmitted).length;
      if (pendingCount > 0) {
        pendingRecipients.push({ userId: member.userId, pendingCount });
      }
    }

    const remindedAt = now;
    await prisma.journeyOccurrence.update({
      where: { id: journey.id },
      data: { feedbackReminderSentAt: remindedAt },
    });
    journeyCount += 1;
    journeyIds.push(journey.id);

    for (const recipient of pendingRecipients) {
      await notifyUser({
        userId: recipient.userId,
        type: NotificationType.feedbackReminder,
        title: 'Share commute feedback',
        body:
          `${journey.circle.name} has arrived at worksite. Share brief commute feedback for `
          + `${recipient.pendingCount} colleague(s) when ready. `
          + 'This is behavioural tags only, not stars or live GPS.',
        priority: NotificationPriority.normal,
      });
      reminded += 1;
    }

    await prisma.domainEvent.create({
      data: {
        type: DomainEventType.journey_feedback_reminder_sent,
        actorUserId,
        subjectType: DomainEventSubjectType.journey,
        subjectId: journey.id,
        payload: {
          reminded: pendingRecipients.length,
          pendingCount: pendingRecipients.length,
          delayMs,
          remindedAt: remindedAt.toISOString(),
          arrivedAt: journey.driverArrivedAtWorksiteAt?.toISOString() ?? null,
        },
      },
    });
  }

  return {
    journeyCount,
    reminded,
    delayMs,
    cutoff: cutoff.toISOString(),
    journeyIds,
  };
}
