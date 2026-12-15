import { JourneyState } from '@prisma/client';

const ACTIVE_NEXT_STATES: JourneyState[] = [
  JourneyState.scheduled,
  JourneyState.awaitingConfirmation,
  JourneyState.confirmed,
];

/** Default hours a completed commute stays on the next-journey board for clear-complete. */
export const DEFAULT_COMPLETED_NEXT_JOURNEY_WINDOW_HOURS = 4;

/** Allowed workplace presets for the completed next-journey window. */
export const COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS = [2, 4, 6, 8, 12] as const;

/** How long a completed commute stays on the next-journey board for clear-complete. */
export const COMPLETED_NEXT_JOURNEY_WINDOW_MS =
  DEFAULT_COMPLETED_NEXT_JOURNEY_WINDOW_HOURS * 60 * 60 * 1000;

/** Active commute states that should win over today's completed journeys. */
export function isActiveNextJourneyState(state: JourneyState | string): boolean {
  return ACTIVE_NEXT_STATES.includes(state as JourneyState);
}

/** Clamp workplace hours to a known preset, defaulting to four hours. */
export function normalizeCompletedNextJourneyWindowHours(
  hours?: number | null,
): number {
  if (
    typeof hours === 'number'
    && (COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS as readonly number[]).includes(hours)
  ) {
    return hours;
  }
  return DEFAULT_COMPLETED_NEXT_JOURNEY_WINDOW_HOURS;
}

/** Earliest complete mark that may still appear on the next-journey board. */
export function completedNextJourneyWindowStart(
  now = new Date(),
  hours: number = DEFAULT_COMPLETED_NEXT_JOURNEY_WINDOW_HOURS,
): Date {
  const normalizedHours = normalizeCompletedNextJourneyWindowHours(hours);
  return new Date(now.getTime() - normalizedHours * 60 * 60 * 1000);
}

/** Default hours after complete before a journey becomes archive-eligible. */
export const DEFAULT_COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOURS =
  DEFAULT_COMPLETED_NEXT_JOURNEY_WINDOW_HOURS;

/** Allowed workplace presets for the completed-journey archive window. */
export const COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOUR_PRESETS =
  COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS;

/** Clamp workplace archive hours to a known preset, defaulting to four hours. */
export function normalizeCompletedJourneyArchiveWindowHours(
  hours?: number | null,
): number {
  return normalizeCompletedNextJourneyWindowHours(hours);
}

/** When a completed mark should leave clear-complete and become archive-eligible. */
export function completedJourneyArchiveAt(
  markedCompleteAt: Date | string,
  hours: number = DEFAULT_COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOURS,
): Date {
  const at = markedCompleteAt instanceof Date
    ? markedCompleteAt
    : new Date(markedCompleteAt);
  const normalizedHours = normalizeCompletedJourneyArchiveWindowHours(hours);
  return new Date(at.getTime() + normalizedHours * 60 * 60 * 1000);
}

/** True when a completed mark is past the workplace archive window. */
export function isCompletedJourneyPastArchiveWindow(
  markedCompleteAt: Date | string | null | undefined,
  hours: number = DEFAULT_COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOURS,
  now: Date = new Date(),
): boolean {
  if (markedCompleteAt == null) return false;
  const at = markedCompleteAt instanceof Date
    ? markedCompleteAt
    : new Date(markedCompleteAt);
  if (Number.isNaN(at.getTime())) return false;
  return now.getTime() >= completedJourneyArchiveAt(at, hours).getTime();
}

/**
 * Prefer an active next journey over a same-day completed one so clear-complete
 * remains available without blocking the upcoming commute board.
 */
export function preferActiveNextJourney<T extends { state: JourneyState | string }>(
  active: T | null | undefined,
  completedToday: T | null | undefined,
): T | null {
  if (active && isActiveNextJourneyState(active.state)) return active;
  if (completedToday && completedToday.state === JourneyState.completed) {
    return completedToday;
  }
  return null;
}

/**
 * Among active journeys from several Circles, pick the earliest scheduled one.
 * Ties keep the first stable candidate in input order.
 */
export function pickEarliestActiveNextJourney<
  T extends { state: JourneyState | string; scheduledFor: Date | string },
>(candidates: T[]): T | null {
  const active = candidates.filter((item) => isActiveNextJourneyState(item.state));
  if (active.length === 0) return null;
  return active.reduce((earliest, candidate) => {
    const earliestAt = new Date(earliest.scheduledFor).getTime();
    const candidateAt = new Date(candidate.scheduledFor).getTime();
    return candidateAt < earliestAt ? candidate : earliest;
  });
}

/**
 * Among completed journeys still inside the clear-complete window, pick the
 * earliest scheduled one across Circles.
 */
export function pickEarliestCompletedNextJourney<
  T extends { state: JourneyState | string; scheduledFor: Date | string },
>(candidates: T[]): T | null {
  const completed = candidates.filter(
    (item) => item.state === JourneyState.completed,
  );
  if (completed.length === 0) return null;
  return completed.reduce((earliest, candidate) => {
    const earliestAt = new Date(earliest.scheduledFor).getTime();
    const candidateAt = new Date(candidate.scheduledFor).getTime();
    return candidateAt < earliestAt ? candidate : earliest;
  });
}
