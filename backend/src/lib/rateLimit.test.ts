import {
  checkRateLimit,
  resetRateLimits,
  snapshotUserRateLimits,
} from './rateLimit';

describe('rateLimit diagnostics', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('snapshots remaining capacity for known user policies', () => {
    checkRateLimit('join:user-1', 10, 60_000);
    checkRateLimit('join:user-1', 10, 60_000);
    checkRateLimit('telemetry:user-1', 30, 60_000);

    const snapshot = snapshotUserRateLimits('user-1', 'profile-1');
    const join = snapshot.find((item) => item.key === 'join');
    const telemetry = snapshot.find((item) => item.key === 'telemetry');
    const message = snapshot.find((item) => item.key === 'message');

    expect(join?.used).toBe(2);
    expect(join?.remaining).toBe(8);
    expect(telemetry?.used).toBe(1);
    expect(message?.used).toBe(0);
    expect(message?.remaining).toBe(20);
  });
});
