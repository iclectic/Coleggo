import { JourneyState } from '@prisma/client';
import {
  COMPLETED_NEXT_JOURNEY_WINDOW_MS,
  completedJourneyArchiveAt,
  completedNextJourneyWindowStart,
  isActiveNextJourneyState,
  isCompletedJourneyPastArchiveWindow,
  normalizeCompletedNextJourneyWindowHours,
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
  it('is four hours before now by default', () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    expect(completedNextJourneyWindowStart(now).toISOString()).toBe(
      new Date(now.getTime() - COMPLETED_NEXT_JOURNEY_WINDOW_MS).toISOString(),
    );
  });

  it('honours a workplace window of two hours', () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    expect(completedNextJourneyWindowStart(now, 2).toISOString()).toBe(
      '2026-12-15T10:00:00.000Z',
    );
  });
});

describe('normalizeCompletedNextJourneyWindowHours', () => {
  it('keeps known presets and defaults unknown values to four', () => {
    expect(normalizeCompletedNextJourneyWindowHours(6)).toBe(6);
    expect(normalizeCompletedNextJourneyWindowHours(3)).toBe(4);
    expect(normalizeCompletedNextJourneyWindowHours(null)).toBe(4);
  });
});

describe('completedJourneyArchiveAt', () => {
  it('archives after the workplace window hours', () => {
    expect(completedJourneyArchiveAt('2026-12-15T08:00:00.000Z', 2).toISOString()).toBe(
      '2026-12-15T10:00:00.000Z',
    );
    expect(
      isCompletedJourneyPastArchiveWindow(
        '2026-12-15T08:00:00.000Z',
        2,
        new Date('2026-12-15T09:59:00.000Z'),
      ),
    ).toBe(false);
    expect(
      isCompletedJourneyPastArchiveWindow(
        '2026-12-15T08:00:00.000Z',
        2,
        new Date('2026-12-15T10:00:00.000Z'),
      ),
    ).toBe(true);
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
