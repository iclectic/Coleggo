import {
  REQUEST_TTL_MS,
  isRequestPastExpiry,
  requestExpiresAt,
} from './requestExpiry';

describe('requestExpiry', () => {
  it('computes expiry from createdAt plus default TTL', () => {
    const createdAt = new Date('2026-12-01T12:00:00.000Z');
    const expiresAt = requestExpiresAt(createdAt);
    expect(expiresAt.toISOString()).toBe('2026-12-08T12:00:00.000Z');
    expect(expiresAt.getTime() - createdAt.getTime()).toBe(REQUEST_TTL_MS);
  });

  it('flags rows past the TTL cutoff', () => {
    const now = new Date('2026-12-10T12:00:00.000Z');
    const fresh = new Date('2026-12-08T12:00:00.000Z');
    const stale = new Date('2026-12-02T12:00:00.000Z');
    expect(isRequestPastExpiry(fresh, now)).toBe(false);
    expect(isRequestPastExpiry(stale, now)).toBe(true);
  });
});
