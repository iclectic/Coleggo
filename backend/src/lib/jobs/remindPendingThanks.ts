import {
  AttendanceStatus,
  DomainEventSubjectType,
  DomainEventType,
  JourneyState,
  NotificationPriority,
  NotificationType,
  type PrismaClient,
} from '@prisma/client';
import { notifyUser } from '../notifyUser';

/** Minutes after complete before reminding passengers who have not thanked. */
export const THANKS_REMINDER_DELAY_MINUTES = 30;

/** Milliseconds after complete before reminding passengers who have not thanked. */
export const THANKS_REMINDER_DELAY_MS = THANKS_REMINDER_DELAY_MINUTES * 60 * 1000;

/**
 * Remind eligible passengers to thank the driver after commute complete.
 * One reminder per completed journey; skips when everyone eligible already thanked.
 */
export async function remindPendingThanks(
  prisma: PrismaClient,
  options?: {
    now?: Date;
    delayMs?: number;
    actorUserId?: string | null;
  },
) {
  const now = options?.now ?? new Date();
  const delayMs = options?.delayMs ?? THANKS_REMINDER_DELAY_MS;
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = new Date(now.getTime() - delayMs);

  const candidates = await prisma.journeyOccurrence.findMany({
    where: {
      state: JourneyState.completed,
      driverMarkedCompleteAt: { not: null, lte: cutoff },
      thanksReminderSentAt: null,
    },
    select: {
      id: true,
      driverId: true,
      driverMarkedCompleteAt: true,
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
      attendances: {
        select: {
          profileId: true,
          status: true,
          thankedDriverAt: true,
        },
      },
    },
  });

  let journeyCount = 0;
  let reminded = 0;
  const journeyIds: string[] = [];

  for (const journey of candidates) {
    const driverId = journey.driverId;
    const statusByProfileId = new Map(
      journey.attendances.map((row) => [row.profileId, row.status]),
    );
    const thankedByProfileId = new Map(
      journey.attendances.map((row) => [row.profileId, Boolean(row.thankedDriverAt)]),
    );
    const pending = journey.circle.memberships.filter((member) => {
      if (driverId && member.profileId === driverId) return false;
      if (statusByProfileId.get(member.profileId) === AttendanceStatus.notTravelling) {
        return false;
      }
      return thankedByProfileId.get(member.profileId) !== true;
    });

    const remindedAt = now;
    await prisma.journeyOccurrence.update({
      where: { id: journey.id },
      data: { thanksReminderSentAt: remindedAt },
    });
    journeyCount += 1;
    journeyIds.push(journey.id);

    for (const member of pending) {
      await notifyUser({
        userId: member.profile.userId,
        type: NotificationType.thanksReminder,
        title: 'Thank the driver when ready',
        body:
          `${journey.circle.name} is complete. Thank the driver when ready if you have not already. `
          + 'This is a courtesy signal, not a tip or live GPS confirmation.',
        priority: NotificationPriority.normal,
      });
      reminded += 1;
    }

    await prisma.domainEvent.create({
      data: {
        type: DomainEventType.journey_thanks_reminder_sent,
        actorUserId,
        subjectType: DomainEventSubjectType.journey,
        subjectId: journey.id,
        payload: {
          reminded: pending.length,
          pendingCount: pending.length,
          delayMs,
          remindedAt: remindedAt.toISOString(),
          completedAt: journey.driverMarkedCompleteAt?.toISOString() ?? null,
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
