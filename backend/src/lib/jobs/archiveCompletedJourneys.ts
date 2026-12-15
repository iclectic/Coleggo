import {
  DomainEventSubjectType,
  DomainEventType,
  JourneyState,
  type PrismaClient,
} from '@prisma/client';
import { assertTransition } from '../journeyStates';
import {
  isCompletedJourneyPastArchiveWindow,
  normalizeCompletedJourneyArchiveWindowHours,
} from '../nextJourney';

/**
 * Archive completed journeys once their workplace archive-window hours elapse.
 * Uses the archive preset, separate from next-journey board visibility.
 */
export async function archiveCompletedJourneys(
  prisma: PrismaClient,
  options?: { now?: Date; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const actorUserId = options?.actorUserId ?? null;
  const broadCutoff = new Date(now.getTime() - 2 * 60 * 60 * 1000);

  const candidates = await prisma.journeyOccurrence.findMany({
    where: {
      state: JourneyState.completed,
      driverMarkedCompleteAt: { not: null, lt: broadCutoff },
    },
    select: {
      id: true,
      state: true,
      driverMarkedCompleteAt: true,
      circle: {
        select: {
          worksite: {
            select: {
              workplace: {
                select: { completedJourneyArchiveWindowHours: true },
              },
            },
          },
        },
      },
    },
  });

  const stale = candidates.filter((journey) => {
    const hours = normalizeCompletedJourneyArchiveWindowHours(
      journey.circle.worksite.workplace.completedJourneyArchiveWindowHours,
    );
    return isCompletedJourneyPastArchiveWindow(
      journey.driverMarkedCompleteAt,
      hours,
      now,
    );
  });

  let archived = 0;
  for (const journey of stale) {
    assertTransition(journey.state, JourneyState.archived);
    await prisma.journeyOccurrence.update({
      where: { id: journey.id },
      data: { state: JourneyState.archived },
    });
    archived += 1;
  }

  const journeyIds = stale.map((row) => row.id);
  await prisma.domainEvent.create({
    data: {
      type: DomainEventType.journey_completed_archived,
      actorUserId,
      subjectType: DomainEventSubjectType.journey,
      subjectId: journeyIds[0] ?? 'completed-journey-archive',
      payload: {
        archived,
        broadCutoff: broadCutoff.toISOString(),
        journeyIds,
      },
    },
  });

  return {
    archived,
    broadCutoff: broadCutoff.toISOString(),
    journeyCount: journeyIds.length,
  };
}
