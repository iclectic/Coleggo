import { JourneyState } from '@prisma/client';
import {
  COMPLETED_NEXT_JOURNEY_WINDOW_MS,
  completedNextJourneyWindowStart,
  isActiveNextJourneyState,
  preferActiveNextJourney,
} from './nextJourney';

describe('preferActiveNextJourney', () => {
  it('returns the active journey when both active and completed exist', () => {
    const active: { id: string; state: JourneyState } = {
      id: 'active',
      state: JourneyState.confirmed,
    };
    const completed: { id: string; state: JourneyState } = {
      id: 'done',
      state: JourneyState.completed,
    };
    expect(preferActiveNextJourney(active, completed)).toEqual(active);
  });

  it('falls back to today completed when no active journey exists', () => {
    const completed: { id: string; state: JourneyState } = {
      id: 'done',
      state: JourneyState.completed,
    };
    expect(preferActiveNextJourney(null, completed)).toEqual(completed);
  });

  it('returns null when neither candidate is usable', () => {
    expect(preferActiveNextJourney(null, null)).toBeNull();
    expect(
      preferActiveNextJourney(
        { id: 'archived', state: JourneyState.archived as JourneyState },
        { id: 'cancelled', state: JourneyState.cancelled as JourneyState },
      ),
    ).toBeNull();
  });
});

describe('isActiveNextJourneyState', () => {
  it('recognises scheduled, awaiting, and confirmed', () => {
    expect(isActiveNextJourneyState(JourneyState.scheduled)).toBe(true);
    expect(isActiveNextJourneyState(JourneyState.awaitingConfirmation)).toBe(true);
    expect(isActiveNextJourneyState(JourneyState.confirmed)).toBe(true);
    expect(isActiveNextJourneyState(JourneyState.completed)).toBe(false);
  });
});

describe('completedNextJourneyWindowStart', () => {
  it('is four hours before now', () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    expect(completedNextJourneyWindowStart(now).toISOString()).toBe(
      new Date(now.getTime() - COMPLETED_NEXT_JOURNEY_WINDOW_MS).toISOString(),
    );
  });
});
