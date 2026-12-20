import { MembershipRole } from '@prisma/client';
import {
  generateUpcomingJourneys,
  isDepartureWindowPast,
  isOvernightDepartureWindow,
  parseDepartureWindow,
  returnCommuteDay,
  scheduledDepartureFor,
  windowEndFor,
} from './generateJourneys';

describe('generateJourneys overnight windows', () => {
  it('parses same-day and overnight windows and rejects zero length', () => {
    expect(parseDepartureWindow('07:05-07:25')).toEqual({ start: 425, end: 445 });
    expect(parseDepartureWindow('22:00-06:00')).toEqual({ start: 1320, end: 360 });
    expect(parseDepartureWindow('07:00-07:00')).toBeNull();
    expect(parseDepartureWindow('not-a-window')).toBeNull();
  });

  it('flags overnight when end is earlier than start', () => {
    expect(isOvernightDepartureWindow(1320, 360)).toBe(true);
    expect(isOvernightDepartureWindow(425, 445)).toBe(false);
  });

  it('schedules departure on the commuting-day start', () => {
    const friday = new Date(Date.UTC(2026, 10, 27)); // Fri 27 Nov 2026
    const scheduled = scheduledDepartureFor(friday, 22 * 60);
    expect(scheduled.toISOString()).toBe('2026-11-27T22:00:00.000Z');
  });

  it('ends overnight windows on the next UTC day', () => {
    const friday = new Date(Date.UTC(2026, 10, 27));
    const end = windowEndFor(friday, 22 * 60, 6 * 60);
    expect(end.toISOString()).toBe('2026-11-28T06:00:00.000Z');
  });

  it('keeps overnight windows creatable after start while the window is open', () => {
    const friday = new Date(Date.UTC(2026, 10, 27));
    const saturdayMorning = new Date(Date.UTC(2026, 10, 28, 1, 0));
    expect(isDepartureWindowPast(friday, 22 * 60, 6 * 60, saturdayMorning)).toBe(
      false,
    );

    const afterWindow = new Date(Date.UTC(2026, 10, 28, 8, 0));
    expect(isDepartureWindowPast(friday, 22 * 60, 6 * 60, afterWindow)).toBe(true);
  });

  it('treats weekend overnight as departure-start day (Fri night into Sat)', () => {
    const friday = new Date(Date.UTC(2026, 10, 27));
    expect(friday.getUTCDay()).toBe(5); // Friday
    const start = scheduledDepartureFor(friday, 22 * 60);
    const end = windowEndFor(friday, 22 * 60, 6 * 60);
    expect(start.getUTCDay()).toBe(5);
    expect(end.getUTCDay()).toBe(6); // Saturday morning
  });

  it('puts a morning ride home on the day after a night-shift departure', () => {
    const friday = new Date(Date.UTC(2026, 10, 27));
    const sameDay = returnCommuteDay(friday, 7 * 60, 17 * 60);
    const nextMorning = returnCommuteDay(friday, 22 * 60, 6 * 60);
    expect(sameDay.toISOString()).toBe('2026-11-27T00:00:00.000Z');
    expect(nextMorning.toISOString()).toBe('2026-11-28T00:00:00.000Z');
  });
});

describe('generateUpcomingJourneys audit events', () => {
  it('records journeys_generated per Circle that receives new occurrences', async () => {
    const now = new Date(Date.UTC(2026, 10, 27, 8, 0)); // Friday morning
    const circle = {
      id: 'circle-1',
      days: [5], // Friday
      departureWindow: '22:00-06:00',
      returnDepartureWindow: '06:20-06:40',
      memberships: [
        { profileId: 'profile-1', role: MembershipRole.organiser },
      ],
    };
    const events: Array<{ type: string; subjectId: string; actorUserId: string | null }> = [];
    const prisma = {
      commuteCircle: {
        findMany: jest.fn(async () => [circle]),
      },
      journeyOccurrence: {
        create: jest.fn(async () => ({ id: 'journey-1' })),
      },
      domainEvent: {
        create: jest.fn(async ({
          data,
        }: {
          data: { type: string; subjectId: string; actorUserId: string | null };
        }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await generateUpcomingJourneys(prisma as never, {
      now,
      daysAhead: 1,
      actorUserId: 'user-facilitator',
    });
    expect(result.created).toBe(2);
    expect(prisma.journeyOccurrence.create).toHaveBeenCalledTimes(2);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: 'journeys_generated',
      subjectId: 'circle-1',
      actorUserId: 'user-facilitator',
      subjectType: 'circle',
      payload: { created: 2, daysAhead: 1 },
    });
  });
});
