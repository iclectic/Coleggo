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
    checkRateLimit('set-password:user-1', 10, 60_000);
    checkRateLimit('verify-workplace:user-1', 10, 60_000);
    checkRateLimit('social-link:user-1', 20, 60_000);
    checkRateLimit('social-unlink:user-1', 20, 60_000);
    checkRateLimit('account-export:user-1', 5, 60_000);
    checkRateLimit('account-delete:user-1', 5, 60_000);
    checkRateLimit('preferences:user-1', 20, 60_000);
    checkRateLimit('migrate:user-1', 10, 60_000);
    checkRateLimit('logout-all:user-1', 10, 60_000);
    checkRateLimit('push-device:user-1', 20, 60_000);
    checkRateLimit('push-test:user-1', 10, 60_000);
    checkRateLimit('manual-job:user-1', 10, 60_000);
    checkRateLimit('legal-hold:user-1', 10, 60_000);
    checkRateLimit('invite-rotate:user-1', 10, 60_000);
    checkRateLimit('message-report:user-1', 20, 60_000);
    checkRateLimit('moderation-review:user-1', 20, 60_000);
    checkRateLimit('incident-report:user-1', 10, 60_000);
    checkRateLimit('incident-update:user-1', 20, 60_000);
    checkRateLimit('validation-session:user-1', 10, 60_000);
    checkRateLimit('validation-session-update:user-1', 20, 60_000);
    checkRateLimit('validation-export:user-1', 5, 60_000);
    checkRateLimit('journey-cancel:user-1', 10, 60_000);

    const snapshot = snapshotUserRateLimits('user-1', 'profile-1');
    const join = snapshot.find((item) => item.key === 'join');
    const telemetry = snapshot.find((item) => item.key === 'telemetry');
    const message = snapshot.find((item) => item.key === 'message');
    const setPassword = snapshot.find((item) => item.key === 'set-password');
    const verifyWorkplace = snapshot.find((item) => item.key === 'verify-workplace');
    const socialLink = snapshot.find((item) => item.key === 'social-link');
    const socialUnlink = snapshot.find((item) => item.key === 'social-unlink');
    const accountExport = snapshot.find((item) => item.key === 'account-export');
    const accountDelete = snapshot.find((item) => item.key === 'account-delete');
    const preferences = snapshot.find((item) => item.key === 'preferences');
    const migrate = snapshot.find((item) => item.key === 'migrate');
    const logoutAll = snapshot.find((item) => item.key === 'logout-all');
    const pushDevice = snapshot.find((item) => item.key === 'push-device');
    const pushTest = snapshot.find((item) => item.key === 'push-test');
    const manualJob = snapshot.find((item) => item.key === 'manual-job');
    const legalHold = snapshot.find((item) => item.key === 'legal-hold');
    const inviteRotate = snapshot.find((item) => item.key === 'invite-rotate');
    const messageReport = snapshot.find((item) => item.key === 'message-report');
    const moderationReview = snapshot.find((item) => item.key === 'moderation-review');
    const incidentReport = snapshot.find((item) => item.key === 'incident-report');
    const incidentUpdate = snapshot.find((item) => item.key === 'incident-update');
    const validationSession = snapshot.find((item) => item.key === 'validation-session');
    const validationSessionUpdate = snapshot.find((item) => item.key === 'validation-session-update');
    const validationExport = snapshot.find((item) => item.key === 'validation-export');
    const journeyCancel = snapshot.find((item) => item.key === 'journey-cancel');

    expect(join?.used).toBe(2);
    expect(join?.remaining).toBe(8);
    expect(telemetry?.used).toBe(1);
    expect(message?.used).toBe(0);
    expect(message?.remaining).toBe(20);
    expect(setPassword?.used).toBe(1);
    expect(setPassword?.remaining).toBe(9);
    expect(verifyWorkplace?.used).toBe(1);
    expect(verifyWorkplace?.remaining).toBe(9);
    expect(socialLink?.used).toBe(1);
    expect(socialLink?.remaining).toBe(19);
    expect(socialUnlink?.used).toBe(1);
    expect(socialUnlink?.remaining).toBe(19);
    expect(accountExport?.used).toBe(1);
    expect(accountExport?.remaining).toBe(4);
    expect(accountDelete?.used).toBe(1);
    expect(accountDelete?.remaining).toBe(4);
    expect(preferences?.used).toBe(1);
    expect(preferences?.remaining).toBe(19);
    expect(migrate?.used).toBe(1);
    expect(migrate?.remaining).toBe(9);
    expect(logoutAll?.used).toBe(1);
    expect(logoutAll?.remaining).toBe(9);
    expect(pushDevice?.used).toBe(1);
    expect(pushDevice?.remaining).toBe(19);
    expect(pushTest?.used).toBe(1);
    expect(pushTest?.remaining).toBe(9);
    expect(manualJob?.used).toBe(1);
    expect(manualJob?.remaining).toBe(9);
    expect(legalHold?.used).toBe(1);
    expect(legalHold?.remaining).toBe(9);
    expect(inviteRotate?.used).toBe(1);
    expect(inviteRotate?.remaining).toBe(9);
    expect(messageReport?.used).toBe(1);
    expect(messageReport?.remaining).toBe(19);
    expect(moderationReview?.used).toBe(1);
    expect(moderationReview?.remaining).toBe(19);
    expect(incidentReport?.used).toBe(1);
    expect(incidentReport?.remaining).toBe(9);
    expect(incidentUpdate?.used).toBe(1);
    expect(incidentUpdate?.remaining).toBe(19);
    expect(validationSession?.used).toBe(1);
    expect(validationSession?.remaining).toBe(9);
    expect(validationSessionUpdate?.used).toBe(1);
    expect(validationSessionUpdate?.remaining).toBe(19);
    expect(validationExport?.used).toBe(1);
    expect(validationExport?.remaining).toBe(4);
    expect(journeyCancel?.used).toBe(1);
    expect(journeyCancel?.remaining).toBe(9);
    expect(snapshot).toHaveLength(26);
  });
});
