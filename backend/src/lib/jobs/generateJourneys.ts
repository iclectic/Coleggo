import {
  DomainEventSubjectType,
  DomainEventType,
  JourneyState,
  MembershipRole,
  PrismaClient,
} from '@prisma/client';

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

/** Parses `HH:MM-HH:MM` into start/end minutes. Equal times are invalid; end < start is overnight. */
export function parseDepartureWindow(
  window: string,
): { start: number; end: number } | null {
  const match = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/.exec(window.trim());
  if (!match) return null;
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start > 1439 ||
    end < 0 ||
    end > 1439 ||
    end === start
  ) {
    return null;
  }
  return { start, end };
}

export function isOvernightDepartureWindow(start: number, end: number): boolean {
  return end < start;
}

/** Departure instant on the given UTC calendar day (commuting days are departure-start days). */
export function scheduledDepartureFor(day: Date, startMinutes: number): Date {
  const scheduledFor = new Date(day);
  scheduledFor.setUTCMinutes(startMinutes);
  return scheduledFor;
}

/** Window end instant; overnight windows end on the next UTC day. */
export function windowEndFor(
  day: Date,
  startMinutes: number,
  endMinutes: number,
): Date {
  const endDay = isOvernightDepartureWindow(startMinutes, endMinutes)
    ? addDays(day, 1)
    : day;
  const endAt = new Date(endDay);
  endAt.setUTCMinutes(endMinutes);
  return endAt;
}

/**
 * Whether a candidate journey for this day should be skipped as already past.
 * Uses window end so late-shift overnight corridors stay creatable while the window is open.
 */
export function isDepartureWindowPast(
  day: Date,
  startMinutes: number,
  endMinutes: number,
  now: Date,
  graceMs = 60 * 60 * 1000,
): boolean {
  const endAt = windowEndFor(day, startMinutes, endMinutes);
  return endAt.getTime() < now.getTime() - graceMs;
}

/**
 * Ride-home day for a commuting day.
 * A return that starts earlier than the inbound departure belongs to the next UTC day,
 * which covers night shifts that leave the worksite in the morning.
 */
export function returnCommuteDay(
  commutingDay: Date,
  outboundStartMinutes: number,
  returnStartMinutes: number,
): Date {
  return returnStartMinutes < outboundStartMinutes
    ? addDays(commutingDay, 1)
    : commutingDay;
}

/** Window used for missed-journey and trip-card timing. */
export function departureWindowForJourney(
  circle: { departureWindow: string; returnDepartureWindow?: string | null },
  direction: string | null | undefined,
): string {
  if (direction === 'returning' && circle.returnDepartureWindow) {
    return circle.returnDepartureWindow;
  }
  return circle.departureWindow;
}

/** Generate upcoming journey occurrences for active circles over the next N days. */
export async function generateUpcomingJourneys(
  prisma: PrismaClient,
  options: { daysAhead?: number; now?: Date; actorUserId?: string | null } = {},
): Promise<{ created: number; skipped: number }> {
  const daysAhead = options.daysAhead ?? 14;
  const now = options.now ?? new Date();
  const today = startOfUtcDay(now);
  const actorUserId = options.actorUserId ?? null;

  const circles = await prisma.commuteCircle.findMany({
    where: { state: { in: ['active', 'full'] } },
    include: {
      memberships: true,
    },
  });

  let created = 0;
  let skipped = 0;

  for (const circle of circles) {
    const organiser = circle.memberships.find((member) => member.role === MembershipRole.organiser)
      ?? circle.memberships.find((member) => member.role === MembershipRole.driver)
      ?? circle.memberships[0];
    const parsed = parseDepartureWindow(circle.departureWindow);
    const startMinutes = parsed?.start ?? 7 * 60;
    const endMinutes = parsed?.end ?? startMinutes + 20;
    const returnParsed = circle.returnDepartureWindow
      ? parseDepartureWindow(circle.returnDepartureWindow)
      : null;
    let createdForCircle = 0;

    for (let offset = 0; offset < daysAhead; offset += 1) {
      const day = addDays(today, offset);
      // JS getUTCDay: 0 Sunday ... 6 Saturday. Product days use 1=Mon ... 7=Sun.
      const productDay = day.getUTCDay() === 0 ? 7 : day.getUTCDay();
      if (!circle.days.includes(productDay)) continue;

      if (isDepartureWindowPast(day, startMinutes, endMinutes, now)) {
        skipped += 1;
      } else {
        const scheduledFor = scheduledDepartureFor(day, startMinutes);
        try {
          await prisma.journeyOccurrence.create({
            data: {
              circleId: circle.id,
              scheduledFor,
              direction: 'outbound',
              state: JourneyState.scheduled,
              driverId: organiser?.profileId,
              attendances: {
                create: circle.memberships.map((member) => ({
                  profileId: member.profileId,
                  status: 'unsure',
                })),
              },
            },
          });
          created += 1;
          createdForCircle += 1;
        } catch {
          skipped += 1;
        }
      }

      if (!returnParsed) continue;
      const returnDay = returnCommuteDay(day, startMinutes, returnParsed.start);
      if (isDepartureWindowPast(returnDay, returnParsed.start, returnParsed.end, now)) {
        skipped += 1;
        continue;
      }
      try {
        await prisma.journeyOccurrence.create({
          data: {
            circleId: circle.id,
            scheduledFor: scheduledDepartureFor(returnDay, returnParsed.start),
            direction: 'returning',
            state: JourneyState.scheduled,
            driverId: organiser?.profileId,
            attendances: {
              create: circle.memberships.map((member) => ({
                profileId: member.profileId,
                status: 'unsure',
              })),
            },
          },
        });
        created += 1;
        createdForCircle += 1;
      } catch {
        skipped += 1;
      }
    }

    if (createdForCircle > 0) {
      await prisma.domainEvent.create({
        data: {
          type: DomainEventType.journeys_generated,
          actorUserId,
          subjectType: DomainEventSubjectType.circle,
          subjectId: circle.id,
          payload: {
            created: createdForCircle,
            daysAhead,
          },
        },
      });
    }
  }

  return { created, skipped };
}
