import {
  DomainEventSubjectType,
  DomainEventType,
  type PrismaClient,
} from '@prisma/client';
import { workingDayExpiryCutoff } from '../workingDayExpiry';

/**
 * Clear passenger thank-you marks once their UTC working day has ended.
 * Manual courtesy signals only; not tips, payments, or live GPS.
 */
export async function expireThanksSignals(
  prisma: PrismaClient,
  options?: { now?: Date; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = workingDayExpiryCutoff(now);

  const stale = await prisma.attendance.findMany({
    where: {
      thankedDriverAt: { not: null, lt: cutoff },
    },
    select: {
      id: true,
      journeyId: true,
      profileId: true,
      thankedDriverAt: true,
    },
  });

  let expired = 0;
  if (stale.length > 0) {
    const result = await prisma.attendance.updateMany({
      where: { id: { in: stale.map((row) => row.id) } },
      data: { thankedDriverAt: null },
    });
    expired = result.count;
  }

  const journeyIds = [...new Set(stale.map((row) => row.journeyId))];
  await prisma.domainEvent.create({
    data: {
      type: DomainEventType.journey_passenger_thanked_expired,
      actorUserId,
      subjectType: DomainEventSubjectType.journey,
      subjectId: journeyIds[0] ?? 'thanks-signal-expiry',
      payload: {
        expired,
        cutoff: cutoff.toISOString(),
        journeyIds,
      },
    },
  });

  return { expired, cutoff: cutoff.toISOString(), journeyCount: journeyIds.length };
}
