import { JourneyState } from '@prisma/client';

const ACTIVE_NEXT_STATES: JourneyState[] = [
  JourneyState.scheduled,
  JourneyState.awaitingConfirmation,
  JourneyState.confirmed,
];

/** How long a completed commute stays on the next-journey board for clear-complete. */
export const COMPLETED_NEXT_JOURNEY_WINDOW_MS = 4 * 60 * 60 * 1000;

/** Active commute states that should win over today's completed journeys. */
export function isActiveNextJourneyState(state: JourneyState | string): boolean {
  return ACTIVE_NEXT_STATES.includes(state as JourneyState);
}

/** Earliest complete mark that may still appear on the next-journey board. */
export function completedNextJourneyWindowStart(now = new Date()): Date {
  return new Date(now.getTime() - COMPLETED_NEXT_JOURNEY_WINDOW_MS);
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
