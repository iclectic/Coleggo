import {
  DomainEventSubjectType,
  DomainEventType,
  JourneyState,
  NotificationPriority,
  NotificationType,
  PrismaClient,
} from '@prisma/client';
import { canTransition } from '../journeyStates';
import { notifyUser } from '../notifyUser';
import {
  departureWindowForJourney,
  isOvernightDepartureWindow,
  parseDepartureWindow,
  windowEndFor,
} from './generateJourneys';

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * True when an unresolved journey should become missed.
 * Same-day windows miss after scheduledFor; overnight windows wait until window end.
 */
export function shouldMarkJourneyMissed(
  scheduledFor: Date,
  departureWindow: string,
  now: Date,
): boolean {
  if (scheduledFor.getTime() >= now.getTime()) return false;
  const parsed = parseDepartureWindow(departureWindow);
  if (!parsed) return true;
  if (!isOvernightDepartureWindow(parsed.start, parsed.end)) return true;
  const day = startOfUtcDay(scheduledFor);
  const endAt = windowEndFor(day, parsed.start, parsed.end);
  return endAt.getTime() < now.getTime();
}

/**
 * Move scheduled journeys into awaitingConfirmation inside the confirmation window,
 * notify circle members, and mark unresolved past journeys as missed.
 */
export async function advanceConfirmationWindows(
  prisma: PrismaClient,
  options: {
    now?: Date;
    /** Hours before departure when confirmation opens. */
    openHoursBefore?: number;
    /** Facilitator who triggered a manual run; scheduled runs leave null. */
    actorUserId?: string | null;
  } = {},
): Promise<{ opened: number; missed: number; reminded: number }> {
  const now = options.now ?? new Date();
  const openHoursBefore = options.openHoursBefore ?? 24;
  const openBeforeMs = openHoursBefore * 60 * 60 * 1000;
  const actorUserId = options.actorUserId ?? null;

  const scheduled = await prisma.journeyOccurrence.findMany({
    where: {
      state: JourneyState.scheduled,
      scheduledFor: {
        lte: new Date(now.getTime() + openBeforeMs),
        gt: now,
      },
    },
    include: {
      circle: {
        select: {
          name: true,
          memberships: {
            where: { paused: false },
            include: { profile: { select: { userId: true } } },
          },
        },
      },
    },
  });

  let opened = 0;
  let reminded = 0;
  for (const journey of scheduled) {
    if (!canTransition(journey.state, JourneyState.awaitingConfirmation)) continue;
    await prisma.journeyOccurrence.update({
      where: { id: journey.id },
      data: { state: JourneyState.awaitingConfirmation },
    });
    await prisma.domainEvent.create({
      data: {
        type: DomainEventType.journey_confirmation_opened,
        actorUserId,
        subjectType: DomainEventSubjectType.journey,
        subjectId: journey.id,
        payload: {
          circleId: journey.circleId,
          scheduledFor: journey.scheduledFor.toISOString(),
        },
      },
    });
    opened += 1;

    for (const member of journey.circle.memberships) {
      await notifyUser({
        userId: member.profile.userId,
        type: NotificationType.confirmationReminder,
        title: 'Confirm tomorrow’s commute',
        body: `Confirmation is open for ${journey.circle.name}. Tell colleagues if you are travelling.`,
        priority: NotificationPriority.actionRequired,
      });
      reminded += 1;
    }
  }

  const unresolved = await prisma.journeyOccurrence.findMany({
    where: {
      state: { in: [JourneyState.scheduled, JourneyState.awaitingConfirmation] },
      scheduledFor: { lt: now },
    },
    include: {
      circle: { select: { departureWindow: true, returnDepartureWindow: true } },
    },
  });

  let missed = 0;
  for (const journey of unresolved) {
    if (
      !shouldMarkJourneyMissed(
        journey.scheduledFor,
        departureWindowForJourney(journey.circle, journey.direction),
        now,
      )
    ) {
      continue;
    }
    if (!canTransition(journey.state, JourneyState.missed)) continue;
    await prisma.journeyOccurrence.update({
      where: { id: journey.id },
      data: { state: JourneyState.missed },
    });
    await prisma.domainEvent.create({
      data: {
        type: DomainEventType.journey_missed,
        actorUserId,
        subjectType: DomainEventSubjectType.journey,
        subjectId: journey.id,
        payload: {
          circleId: journey.circleId,
          previousState: journey.state,
          scheduledFor: journey.scheduledFor.toISOString(),
        },
      },
    });
    missed += 1;
  }

  return { opened, missed, reminded };
}
