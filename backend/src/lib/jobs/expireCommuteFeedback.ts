import {
  DomainEventSubjectType,
  DomainEventType,
  type PrismaClient,
} from '@prisma/client';

/** Start of the current UTC day; feedback updated before this is past its working day. */
export function commuteFeedbackExpiryCutoff(now: Date = new Date()): Date {
  return new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    0,
    0,
    0,
    0,
  ));
}

/**
 * Purge peer commute feedback once its UTC working day has ended.
 * Keeps trip-card tags privacy-safe without inventing live GPS.
 */
export async function expireCommuteFeedback(
  prisma: PrismaClient,
  options?: { now?: Date; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = commuteFeedbackExpiryCutoff(now);

  const stale = await prisma.journeyFeedback.findMany({
    where: { updatedAt: { lt: cutoff } },
    select: {
      id: true,
      journeyId: true,
      fromProfileId: true,
      aboutProfileId: true,
    },
  });

  let expired = 0;
  if (stale.length > 0) {
    const result = await prisma.journeyFeedback.deleteMany({
      where: { id: { in: stale.map((row) => row.id) } },
    });
    expired = result.count;
  }

  const journeyIds = [...new Set(stale.map((row) => row.journeyId))];
  await prisma.domainEvent.create({
    data: {
      type: DomainEventType.journey_commute_feedback_expired,
      actorUserId,
      subjectType: DomainEventSubjectType.journey,
      subjectId: journeyIds[0] ?? 'commute-feedback-expiry',
      payload: {
        expired,
        cutoff: cutoff.toISOString(),
        journeyIds,
      },
    },
  });

  return { expired, cutoff: cutoff.toISOString(), journeyCount: journeyIds.length };
}
