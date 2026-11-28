import { shouldMarkJourneyMissed } from './confirmationWindows';

describe('confirmationWindows overnight missed math', () => {
  it('marks same-day windows missed after scheduledFor', () => {
    const scheduledFor = new Date('2026-11-28T07:00:00.000Z');
    const now = new Date('2026-11-28T07:05:00.000Z');
    expect(shouldMarkJourneyMissed(scheduledFor, '07:00-07:20', now)).toBe(true);
  });

  it('keeps overnight journeys open until window end', () => {
    const scheduledFor = new Date('2026-11-27T22:00:00.000Z');
    const duringWindow = new Date('2026-11-28T01:00:00.000Z');
    expect(
      shouldMarkJourneyMissed(scheduledFor, '22:00-06:00', duringWindow),
    ).toBe(false);

    const afterWindow = new Date('2026-11-28T06:30:00.000Z');
    expect(
      shouldMarkJourneyMissed(scheduledFor, '22:00-06:00', afterWindow),
    ).toBe(true);
  });

  it('does not mark future journeys as missed', () => {
    const scheduledFor = new Date('2026-11-28T22:00:00.000Z');
    const now = new Date('2026-11-28T10:00:00.000Z');
    expect(shouldMarkJourneyMissed(scheduledFor, '22:00-06:00', now)).toBe(false);
  });
});
