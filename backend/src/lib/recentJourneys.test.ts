import { JourneyState } from '@prisma/client';
import {
  normalizeRecentJourneyLimit,
  normalizeRecentJourneyOffset,
  pickRecentMemberJourneys,
  toRecentJourneySummary,
} from './recentJourneys';

describe('recentJourneys', () => {
  it('normalises the recent history page size and offset', () => {
    expect(normalizeRecentJourneyLimit(undefined)).toBe(10);
    expect(normalizeRecentJourneyLimit(0)).toBe(10);
    expect(normalizeRecentJourneyLimit(3)).toBe(3);
    expect(normalizeRecentJourneyLimit(100)).toBe(25);
    expect(normalizeRecentJourneyOffset(undefined)).toBe(0);
    expect(normalizeRecentJourneyOffset(-4)).toBe(0);
    expect(normalizeRecentJourneyOffset(12)).toBe(12);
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
