import {
  DomainEventSubjectType,
  DomainEventType,
  type PrismaClient,
} from '@prisma/client';
import { workingDayExpiryCutoff } from '../workingDayExpiry';

/**
 * Clear driver and passenger delay marks once their UTC working day has ended.
 * Manual minute estimates only; not live traffic ETA or GPS.
 */
export async function expireDelaySignals(
  prisma: PrismaClient,
  options?: { now?: Date; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = workingDayExpiryCutoff(now);

  const staleDriver = await prisma.journeyOccurrence.findMany({
    where: {
      driverDelayedAt: { not: null, lt: cutoff },
    },
    select: { id: true },
  });

  let driverExpired = 0;
  if (staleDriver.length > 0) {
    const result = await prisma.journeyOccurrence.updateMany({
      where: { id: { in: staleDriver.map((row) => row.id) } },
      data: { driverDelayedAt: null, driverDelayMinutes: null },
    });
    driverExpired = result.count;
  }

  const stalePassenger = await prisma.attendance.findMany({
    where: {
      passengerDelayedAt: { not: null, lt: cutoff },
    },
    select: { id: true, journeyId: true },
  });

  let passengerExpired = 0;
  if (stalePassenger.length > 0) {
    const result = await prisma.attendance.updateMany({
      where: { id: { in: stalePassenger.map((row) => row.id) } },
      data: { passengerDelayedAt: null, passengerDelayMinutes: null },
    });
    passengerExpired = result.count;
  }

  const journeyIds = [
    ...new Set([
      ...staleDriver.map((row) => row.id),
      ...stalePassenger.map((row) => row.journeyId),
    ]),
  ];
  const expired = driverExpired + passengerExpired;

  await prisma.domainEvent.create({
    data: {
      type: DomainEventType.journey_delay_signal_expired,
      actorUserId,
      subjectType: DomainEventSubjectType.journey,
      subjectId: journeyIds[0] ?? 'delay-signal-expiry',
      payload: {
        expired,
        driverExpired,
        passengerExpired,
        cutoff: cutoff.toISOString(),
        journeyIds,
      },
    },
  });

  return {
    expired,
    driverExpired,
    passengerExpired,
    cutoff: cutoff.toISOString(),
    journeyCount: journeyIds.length,
  };
}
