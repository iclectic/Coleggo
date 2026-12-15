import { JourneyState } from '@prisma/client';

const ACTIVE_NEXT_STATES: JourneyState[] = [
  JourneyState.scheduled,
  JourneyState.awaitingConfirmation,
  JourneyState.confirmed,
];

/** Active commute states that should win over today's completed journeys. */
export function isActiveNextJourneyState(state: JourneyState | string): boolean {
  return ACTIVE_NEXT_STATES.includes(state as JourneyState);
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
