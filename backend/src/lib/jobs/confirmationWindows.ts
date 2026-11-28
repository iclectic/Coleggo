import { JourneyState, PrismaClient } from '@prisma/client';
import { canTransition } from '../journeyStates';
import {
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
 * and mark unresolved past journeys as missed.
 */
export async function advanceConfirmationWindows(
  prisma: PrismaClient,
  options: {
    now?: Date;
    /** Hours before departure when confirmation opens. */
    openHoursBefore?: number;
  } = {},
): Promise<{ opened: number; missed: number }> {
  const now = options.now ?? new Date();
  const openHoursBefore = options.openHoursBefore ?? 24;
  const openBeforeMs = openHoursBefore * 60 * 60 * 1000;

  const scheduled = await prisma.journeyOccurrence.findMany({
    where: {
      state: JourneyState.scheduled,
      scheduledFor: {
        lte: new Date(now.getTime() + openBeforeMs),
        gt: now,
      },
    },
  });

  let opened = 0;
  for (const journey of scheduled) {
    if (!canTransition(journey.state, JourneyState.awaitingConfirmation)) continue;
    await prisma.journeyOccurrence.update({
      where: { id: journey.id },
      data: { state: JourneyState.awaitingConfirmation },
    });
    opened += 1;
  }

  const unresolved = await prisma.journeyOccurrence.findMany({
    where: {
      state: { in: [JourneyState.scheduled, JourneyState.awaitingConfirmation] },
      scheduledFor: { lt: now },
    },
    include: {
      circle: { select: { departureWindow: true } },
    },
  });

  let missed = 0;
  for (const journey of unresolved) {
    if (
      !shouldMarkJourneyMissed(
        journey.scheduledFor,
        journey.circle.departureWindow,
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
    missed += 1;
  }

  return { opened, missed };
}
