import { JourneyState } from '@prisma/client';
import {
  COMPLETED_NEXT_JOURNEY_WINDOW_MS,
  completedNextJourneyWindowStart,
  isActiveNextJourneyState,
  pickEarliestActiveNextJourney,
  pickEarliestCompletedNextJourney,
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

describe('pickEarliestActiveNextJourney', () => {
  it('picks the earliest active journey across Circles', () => {
    const later = {
      id: 'later',
      state: JourneyState.confirmed,
      scheduledFor: '2026-12-15T08:00:00.000Z',
    };
    const earlier = {
      id: 'earlier',
      state: JourneyState.scheduled,
      scheduledFor: '2026-12-15T07:00:00.000Z',
    };
    expect(pickEarliestActiveNextJourney([later, earlier])).toEqual(earlier);
  });

  it('ignores completed candidates when selecting active', () => {
    expect(
      pickEarliestActiveNextJourney([
        {
          id: 'done',
          state: JourneyState.completed,
          scheduledFor: '2026-12-15T06:00:00.000Z',
        },
      ]),
    ).toBeNull();
  });
});

describe('pickEarliestCompletedNextJourney', () => {
  it('picks the earliest completed journey across Circles', () => {
    const later = {
      id: 'later-done',
      state: JourneyState.completed,
      scheduledFor: '2026-12-15T09:00:00.000Z',
    };
    const earlier = {
      id: 'earlier-done',
      state: JourneyState.completed,
      scheduledFor: '2026-12-15T08:00:00.000Z',
    };
    expect(pickEarliestCompletedNextJourney([later, earlier])).toEqual(earlier);
  });
});
