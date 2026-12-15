import {
  isPastWorkingDay,
  workingDayExpiresAt,
  workingDayExpiryCutoff,
} from './workingDayExpiry';

describe('workingDayExpiry', () => {
  it('expires at the start of the next UTC day', () => {
    expect(workingDayExpiresAt('2026-12-15T07:48:00.000Z').toISOString()).toBe(
      '2026-12-16T00:00:00.000Z',
    );
    expect(isPastWorkingDay('2026-12-15T07:48:00.000Z', new Date('2026-12-15T23:59:00.000Z')))
      .toBe(false);
    expect(isPastWorkingDay('2026-12-15T07:48:00.000Z', new Date('2026-12-16T00:00:00.000Z')))
      .toBe(true);
  });

  it('uses the start of the current UTC day as the purge cutoff', () => {
    expect(workingDayExpiryCutoff(new Date('2026-12-16T08:00:00.000Z')).toISOString()).toBe(
      '2026-12-16T00:00:00.000Z',
    );
  });
});
