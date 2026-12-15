import { JourneyState } from '@prisma/client';
import {
  normalizeRecentJourneyCursor,
  normalizeRecentJourneyLimit,
  normalizeRecentJourneyOffset,
  normalizeRecentJourneyCircleId,
  normalizeRecentJourneyDateBound,
  normalizeRecentJourneyStateFilter,
  nextRecentJourneyCursor,
  pickRecentMemberJourneys,
  recentJourneyScheduledForWhere,
  recentJourneyStatesForFilter,
  resolveRecentJourneyCircleIds,
  resolveRecentJourneyScheduledForRange,
  toRecentJourneySummary,
  trimRecentJourneyOverfetch,
} from './recentJourneys';

describe('recentJourneys', () => {
  it('normalises the recent history page size, offset and cursor', () => {
    expect(normalizeRecentJourneyLimit(undefined)).toBe(10);
    expect(normalizeRecentJourneyLimit(0)).toBe(10);
    expect(normalizeRecentJourneyLimit(3)).toBe(3);
    expect(normalizeRecentJourneyLimit(100)).toBe(25);
    expect(normalizeRecentJourneyOffset(undefined)).toBe(0);
    expect(normalizeRecentJourneyOffset(-4)).toBe(0);
    expect(normalizeRecentJourneyOffset(12)).toBe(12);
    expect(normalizeRecentJourneyCursor(undefined)).toBeNull();
    expect(normalizeRecentJourneyCursor('  ')).toBeNull();
    expect(normalizeRecentJourneyCursor(' journey-abc ')).toBe('journey-abc');
  });

  it('normalises completed and archived history state filters', () => {
    expect(normalizeRecentJourneyStateFilter(undefined)).toBe('all');
    expect(normalizeRecentJourneyStateFilter('Completed')).toBe('completed');
    expect(normalizeRecentJourneyStateFilter('archived')).toBe('archived');
    expect(normalizeRecentJourneyStateFilter('unknown')).toBe('all');
    expect(recentJourneyStatesForFilter('all')).toEqual([
      JourneyState.completed,
      JourneyState.archived,
    ]);
    expect(recentJourneyStatesForFilter('completed')).toEqual([
      JourneyState.completed,
    ]);
    expect(recentJourneyStatesForFilter('archived')).toEqual([
      JourneyState.archived,
    ]);
  });

  it('resolves an optional Circle history filter for members only', () => {
    expect(normalizeRecentJourneyCircleId('  circle-1 ')).toBe('circle-1');
    expect(normalizeRecentJourneyCircleId('')).toBeNull();
    expect(
      resolveRecentJourneyCircleIds(['c1', 'c2'], null),
    ).toEqual({ circleIds: ['c1', 'c2'], circleId: null });
    expect(
      resolveRecentJourneyCircleIds(['c1', 'c2'], 'c2'),
    ).toEqual({ circleIds: ['c2'], circleId: 'c2' });
    expect(
      resolveRecentJourneyCircleIds(['c1', 'c2'], 'other'),
    ).toEqual({ circleIds: [], circleId: 'other' });
  });

  it('normalises optional history date bounds on scheduledFor', () => {
    expect(normalizeRecentJourneyDateBound(undefined)).toBeNull();
    expect(normalizeRecentJourneyDateBound('not-a-date')).toBeNull();
    expect(normalizeRecentJourneyDateBound('2026-12-01', 'start')?.toISOString())
      .toBe('2026-12-01T00:00:00.000Z');
    expect(normalizeRecentJourneyDateBound('2026-12-01', 'end')?.toISOString())
      .toBe('2026-12-01T23:59:59.999Z');
    expect(
      normalizeRecentJourneyDateBound('2026-12-15T07:10:00.000Z')?.toISOString(),
    ).toBe('2026-12-15T07:10:00.000Z');

    const range = resolveRecentJourneyScheduledForRange({
      from: '2026-12-10',
      to: '2026-12-01',
    });
    expect(range.from?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(range.to?.toISOString()).toBe('2026-12-10T23:59:59.999Z');

    expect(
      recentJourneyScheduledForWhere({
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2026-12-07T23:59:59.999Z'),
      }),
    ).toEqual({
      gte: new Date('2026-12-01T00:00:00.000Z'),
      lte: new Date('2026-12-07T23:59:59.999Z'),
    });
    expect(recentJourneyScheduledForWhere({})).toBeUndefined();
  });

  it('returns the next keyset cursor from the last page item', () => {
    expect(nextRecentJourneyCursor([{ id: 'a' }, { id: 'b' }], true)).toBe('b');
    expect(nextRecentJourneyCursor([{ id: 'a' }], false)).toBeNull();
    expect(nextRecentJourneyCursor([], true)).toBeNull();
  });

  it('trims a database over-fetch into a page beyond a former in-memory window', () => {
    // Simulate Prisma skip:50, take:11 after the old 50-row fetch cap.
    const overfetch = Array.from({ length: 11 }, (_, index) => ({
      id: `past-window-${50 + index}`,
    }));
    const page = trimRecentJourneyOverfetch(overfetch, 10, 50);
    expect(page.items.map((item) => item.id)).toEqual([
      'past-window-50',
      'past-window-51',
      'past-window-52',
      'past-window-53',
      'past-window-54',
      'past-window-55',
      'past-window-56',
      'past-window-57',
      'past-window-58',
      'past-window-59',
    ]);
    expect(page.hasMore).toBe(true);
    expect(page.offset).toBe(50);
    expect(page.limit).toBe(10);

    const last = trimRecentJourneyOverfetch(
      [{ id: 'past-window-60' }],
      10,
      60,
    );
    expect(last.items.map((item) => item.id)).toEqual(['past-window-60']);
    expect(last.hasMore).toBe(false);
    expect(last.offset).toBe(60);
  });

  it('orders completed and archived journeys newest first with paging', () => {
    const page = pickRecentMemberJourneys(
      [
        {
          id: 'old-completed',
          scheduledFor: new Date('2026-12-10T07:00:00.000Z'),
          state: JourneyState.completed,
          driverMarkedCompleteAt: new Date('2026-12-10T08:00:00.000Z'),
        },
        {
          id: 'scheduled',
          scheduledFor: new Date('2026-12-16T07:00:00.000Z'),
          state: JourneyState.scheduled,
          driverMarkedCompleteAt: null,
        },
        {
          id: 'new-archived',
          scheduledFor: new Date('2026-12-14T07:00:00.000Z'),
          state: JourneyState.archived,
          driverMarkedCompleteAt: new Date('2026-12-14T08:10:00.000Z'),
        },
        {
          id: 'mid-completed',
          scheduledFor: new Date('2026-12-12T07:00:00.000Z'),
          state: JourneyState.completed,
          driverMarkedCompleteAt: new Date('2026-12-12T08:05:00.000Z'),
        },
      ],
      2,
    );
    expect(page.items.map((item) => item.id)).toEqual([
      'new-archived',
      'mid-completed',
    ]);
    expect(page.hasMore).toBe(true);
    expect(page.offset).toBe(0);
    expect(page.limit).toBe(2);

    const next = pickRecentMemberJourneys(
      [
        {
          id: 'old-completed',
          scheduledFor: new Date('2026-12-10T07:00:00.000Z'),
          state: JourneyState.completed,
          driverMarkedCompleteAt: new Date('2026-12-10T08:00:00.000Z'),
        },
        {
          id: 'new-archived',
          scheduledFor: new Date('2026-12-14T07:00:00.000Z'),
          state: JourneyState.archived,
          driverMarkedCompleteAt: new Date('2026-12-14T08:10:00.000Z'),
        },
        {
          id: 'mid-completed',
          scheduledFor: new Date('2026-12-12T07:00:00.000Z'),
          state: JourneyState.completed,
          driverMarkedCompleteAt: new Date('2026-12-12T08:05:00.000Z'),
        },
      ],
      2,
      2,
    );
    expect(next.items.map((item) => item.id)).toEqual(['old-completed']);
    expect(next.hasMore).toBe(false);
    expect(next.offset).toBe(2);
  });

  it('builds a history summary without inventing live GPS', () => {
    expect(
      toRecentJourneySummary({
        id: 'j1',
        scheduledFor: new Date('2026-12-15T07:00:00.000Z'),
        state: JourneyState.completed,
        driverMarkedCompleteAt: new Date('2026-12-15T08:05:00.000Z'),
        circleId: 'c1',
        circleName: 'Solihull early',
        worksiteName: 'Riverside Gate',
        workplaceName: 'Green Corridor',
        meetingPointLabel: 'Solihull station entrance',
      }),
    ).toEqual({
      id: 'j1',
      scheduledFor: new Date('2026-12-15T07:00:00.000Z'),
      state: JourneyState.completed,
      driverMarkedCompleteAt: new Date('2026-12-15T08:05:00.000Z'),
      circleId: 'c1',
      circleName: 'Solihull early',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      meetingPointLabel: 'Solihull station entrance',
    });
  });
});
