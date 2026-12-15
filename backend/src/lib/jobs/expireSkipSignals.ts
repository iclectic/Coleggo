import {
  AttendanceStatus,
  DomainEventSubjectType,
  DomainEventType,
  type PrismaClient,
} from '@prisma/client';
import { assertAttendanceTransition } from '../attendanceStates';
import { workingDayExpiryCutoff } from '../workingDayExpiry';

/**
 * Clear skip-today marks once their UTC working day has ended.
 * Restores attendance to unsure so the colleague can rejoin pickup signals.
 */
export async function expireSkipSignals(
  prisma: PrismaClient,
  options?: { now?: Date; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = workingDayExpiryCutoff(now);

  const stale = await prisma.attendance.findMany({
    where: {
      status: AttendanceStatus.notTravelling,
      skippedAt: { not: null, lt: cutoff },
    },
    select: {
      id: true,
      journeyId: true,
      status: true,
      skippedAt: true,
    },
  });

  let expired = 0;
  for (const row of stale) {
    assertAttendanceTransition(row.status, AttendanceStatus.unsure);
    await prisma.attendance.update({
      where: { id: row.id },
      data: {
        status: AttendanceStatus.unsure,
        skippedAt: null,
      },
    });
    expired += 1;
  }

  const journeyIds = [...new Set(stale.map((row) => row.journeyId))];
  await prisma.domainEvent.create({
    data: {
      type: DomainEventType.journey_passenger_skip_expired,
      actorUserId,
      subjectType: DomainEventSubjectType.journey,
      subjectId: journeyIds[0] ?? 'skip-signal-expiry',
      payload: {
        expired,
        cutoff: cutoff.toISOString(),
        journeyIds,
      },
    },
  });

  return { expired, cutoff: cutoff.toISOString(), journeyCount: journeyIds.length };
}
