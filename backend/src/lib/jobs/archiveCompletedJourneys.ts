import {
  DomainEventSubjectType,
  DomainEventType,
  JourneyState,
  type PrismaClient,
} from '@prisma/client';
import { assertTransition } from '../journeyStates';
import { workingDayExpiryCutoff } from '../workingDayExpiry';

/**
 * Archive completed journeys once their UTC working day has ended.
 * Keeps clear-complete available only during the same working day.
 */
export async function archiveCompletedJourneys(
  prisma: PrismaClient,
  options?: { now?: Date; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = workingDayExpiryCutoff(now);

  const stale = await prisma.journeyOccurrence.findMany({
    where: {
      state: JourneyState.completed,
      driverMarkedCompleteAt: { not: null, lt: cutoff },
    },
    select: {
      id: true,
      state: true,
      driverMarkedCompleteAt: true,
    },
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
        cutoff: cutoff.toISOString(),
        journeyIds,
      },
    },
  });

  return { archived, cutoff: cutoff.toISOString(), journeyCount: journeyIds.length };
}
