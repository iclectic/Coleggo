import {
  isDepartureWindowPast,
  isOvernightDepartureWindow,
  parseDepartureWindow,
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
});
