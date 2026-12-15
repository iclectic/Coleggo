import { isInQuietHours } from './quietHours';

function atUtcMinute(minuteOfDay: number): Date {
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  return new Date(Date.UTC(2026, 0, 1, hours, minutes, 0));
}

describe('isInQuietHours', () => {
  it('treats equal start and end as all-day quiet', () => {
    expect(isInQuietHours(atUtcMinute(0), 500, 500)).toBe(true);
    expect(isInQuietHours(atUtcMinute(1439), 0, 0)).toBe(true);
  });

  it('treats 0..1439 as all-day quiet including the final UTC minute', () => {
    expect(isInQuietHours(atUtcMinute(0), 0, 1439)).toBe(true);
    expect(isInQuietHours(atUtcMinute(720), 0, 1439)).toBe(true);
    expect(isInQuietHours(atUtcMinute(1439), 0, 1439)).toBe(true);
  });

  it('uses half-open same-day windows', () => {
    expect(isInQuietHours(atUtcMinute(9 * 60), 9 * 60, 17 * 60)).toBe(true);
    expect(isInQuietHours(atUtcMinute(17 * 60 - 1), 9 * 60, 17 * 60)).toBe(true);
    expect(isInQuietHours(atUtcMinute(17 * 60), 9 * 60, 17 * 60)).toBe(false);
  });

  it('supports overnight windows', () => {
    expect(isInQuietHours(atUtcMinute(22 * 60), 22 * 60, 7 * 60)).toBe(true);
    expect(isInQuietHours(atUtcMinute(6 * 60), 22 * 60, 7 * 60)).toBe(true);
    expect(isInQuietHours(atUtcMinute(7 * 60), 22 * 60, 7 * 60)).toBe(false);
    expect(isInQuietHours(atUtcMinute(12 * 60), 22 * 60, 7 * 60)).toBe(false);
  });

  it('returns false when either bound is missing', () => {
    expect(isInQuietHours(atUtcMinute(100), null, 200)).toBe(false);
    expect(isInQuietHours(atUtcMinute(100), 0, undefined)).toBe(false);
  });
});
