import { JourneyState } from '@prisma/client';
import {
  normalizeRecentJourneyLimit,
  pickRecentMemberJourneys,
  toRecentJourneySummary,
} from './recentJourneys';

describe('recentJourneys', () => {
  it('normalises the recent history page size', () => {
    expect(normalizeRecentJourneyLimit(undefined)).toBe(10);
    expect(normalizeRecentJourneyLimit(0)).toBe(10);
    expect(normalizeRecentJourneyLimit(3)).toBe(3);
    expect(normalizeRecentJourneyLimit(100)).toBe(25);
  });

  it('orders completed and archived journeys newest first', () => {
    const picked = pickRecentMemberJourneys(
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
    expect(picked.map((item) => item.id)).toEqual([
      'new-archived',
      'mid-completed',
    ]);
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
