import { AttendanceStatus, JourneyState, type Attendance, type CancellationRecord, type JourneyOccurrence } from '@prisma/client';

const LATE_WINDOW_MS = 2 * 60 * 60 * 1000;

export function computeLateCancellationRate(
  journeys: Array<JourneyOccurrence & { cancellations: CancellationRecord[] }>,
): number | null {
  let cancelled = 0;
  let late = 0;
  for (const journey of journeys) {
    if (journey.state !== JourneyState.cancelled) continue;
    cancelled += 1;
    const cancellation = journey.cancellations[0];
    if (!cancellation) continue;
    const lead = journey.scheduledFor.getTime() - cancellation.createdAt.getTime();
    if (lead >= 0 && lead <= LATE_WINDOW_MS) late += 1;
  }
  return cancelled === 0 ? null : late / cancelled;
}

/** Median minutes from journey creation to first travelling attendance. */
export function computeMedianTimeToConfirmMinutes(
  journeys: Array<JourneyOccurrence & { attendances: Attendance[] }>,
): number | null {
  const samples: number[] = [];
  for (const journey of journeys) {
    const firstConfirm = journey.attendances
      .filter((attendance) => attendance.status === AttendanceStatus.travelling)
      .map((attendance) => attendance.updatedAt.getTime())
      .sort((a, b) => a - b)[0];
    if (!firstConfirm) continue;
    const minutes = (firstConfirm - journey.createdAt.getTime()) / 60_000;
    if (minutes >= 0) samples.push(minutes);
  }
  if (samples.length === 0) return null;
  samples.sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);
  return samples.length % 2 === 0
    ? (samples[mid - 1] + samples[mid]) / 2
    : samples[mid];
}
