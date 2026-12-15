import type { Response } from 'express';
import {
  checkRateLimit,
  resetRateLimits,
  respondRateLimited,
  snapshotIpRateLimits,
  snapshotUserRateLimits,
} from './rateLimit';

describe('respondRateLimited', () => {
  it('sets Retry-After and returns retryAfterSeconds in the body', () => {
    const headers: Record<string, string> = {};
    let statusCode = 0;
    let body: unknown;
    const res = {
      setHeader(name: string, value: string) {
        headers[name] = value;
      },
      status(code: number) {
        statusCode = code;
        return {
          json(payload: unknown) {
            body = payload;
          },
        };
      },
    } as unknown as Response;

    respondRateLimited(res, { retryAfterSeconds: 12 }, 'Too many attempts. Please wait a minute.');

    expect(statusCode).toBe(429);
    expect(headers['Retry-After']).toBe('12');
    expect(body).toEqual({
      error: 'Too many attempts. Please wait a minute.',
      retryAfterSeconds: 12,
    });
  });

  it('floors missing retryAfterSeconds to 60', () => {
    const headers: Record<string, string> = {};
    const res = {
      setHeader(name: string, value: string) {
        headers[name] = value;
      },
      status() {
        return { json() {} };
      },
    } as unknown as Response;

    respondRateLimited(res, { retryAfterSeconds: 0 }, 'Too many attempts. Please wait a minute.');
    expect(headers['Retry-After']).toBe('60');
  });

  it('accepts optional audit metadata without throwing when omitted', () => {
    const res = {
      setHeader() {},
      status() {
        return { json() {} };
      },
    } as unknown as Response;

    expect(() =>
      respondRateLimited(res, { retryAfterSeconds: 5 }, 'Too many attempts. Please wait a minute.'),
    ).not.toThrow();
  });
});

describe('rateLimit diagnostics', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('snapshots remaining capacity for known user policies', () => {
    checkRateLimit('join:user-1', 10, 60_000);
    checkRateLimit('join:user-1', 10, 60_000);
    checkRateLimit('telemetry:user-1', 30, 60_000);
    checkRateLimit('set-password:user-1', 10, 60_000);
    checkRateLimit('verify-workplace-start:user-1', 5, 60_000);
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
    checkRateLimit('workplace-completed-window:user-1', 10, 60_000);
    checkRateLimit('workplace-archive-window:user-1', 10, 60_000);
    checkRateLimit('message-report:user-1', 20, 60_000);
    checkRateLimit('moderation-review:user-1', 20, 60_000);
    checkRateLimit('incident-report:user-1', 10, 60_000);
    checkRateLimit('incident-update:user-1', 20, 60_000);
    checkRateLimit('validation-session:user-1', 10, 60_000);
    checkRateLimit('validation-session-update:user-1', 20, 60_000);
    checkRateLimit('validation-export:user-1', 5, 60_000);
    checkRateLimit('journey-cancel:user-1', 10, 60_000);
    checkRateLimit('journey-backup:user-1', 10, 60_000);
    checkRateLimit('request-cancel:user-1', 20, 60_000);
    checkRateLimit('circle-accept:user-1', 20, 60_000);
    checkRateLimit('circle-decline:user-1', 20, 60_000);
    checkRateLimit('circle-leave:user-1', 10, 60_000);
    checkRateLimit('circle-pause:user-1', 10, 60_000);
    checkRateLimit('circle-settings:user-1', 20, 60_000);
    checkRateLimit('cost-share-apply:user-1', 10, 60_000);
    checkRateLimit('backup-driver:user-1', 10, 60_000);
    checkRateLimit('transfer-organiser:user-1', 10, 60_000);
    checkRateLimit('pause-participation:user-1', 20, 60_000);
    checkRateLimit('notif-read:user-1', 30, 60_000);
    checkRateLimit('match:user-1', 30, 60_000);
    checkRateLimit('profiles:user-1', 30, 60_000);
    checkRateLimit('reliability:user-1', 30, 60_000);
    checkRateLimit('metrics:user-1', 60, 60_000);
    checkRateLimit('notif-list:user-1', 60, 60_000);
    checkRateLimit('circles-read:user-1', 60, 60_000);
    checkRateLimit('journeys-next:user-1', 60, 60_000);
    checkRateLimit('requests-mine:user-1', 60, 60_000);
    checkRateLimit('messages-read:user-1', 60, 60_000);
    checkRateLimit('incidents-read:user-1', 60, 60_000);
    checkRateLimit('moderation-read:user-1', 60, 60_000);
    checkRateLimit('legal-holds-read:user-1', 60, 60_000);
    checkRateLimit('push-read:user-1', 60, 60_000);
    checkRateLimit('auth-read:user-1', 60, 60_000);
    checkRateLimit('telemetry-read:user-1', 60, 60_000);
    checkRateLimit('validation-read:user-1', 60, 60_000);
    checkRateLimit('workplaces-read:user-1', 60, 60_000);
    checkRateLimit('jobs-catalog:user-1', 60, 60_000);
    checkRateLimit('meeting-places:user-1', 60, 60_000);
    checkRateLimit('world-cities:user-1', 60, 60_000);
    checkRateLimit('location-share:user-1', 30, 60_000);
    checkRateLimit('waiting-pickup:user-1', 20, 60_000);
    checkRateLimit('spot-vehicle:user-1', 20, 60_000);
    checkRateLimit('walking-pickup:user-1', 20, 60_000);
    checkRateLimit('passenger-boarded:user-1', 20, 60_000);
    checkRateLimit('passenger-worksite:user-1', 20, 60_000);
    checkRateLimit('driver-enroute:user-1', 20, 60_000);
    checkRateLimit('refresh-progress:user-1', 20, 60_000);
    checkRateLimit('refresh-readiness:user-1', 20, 60_000);
    checkRateLimit('refresh-delay:user-1', 20, 60_000);
    checkRateLimit('refresh-skip:user-1', 20, 60_000);
    checkRateLimit('refresh-ack:user-1', 20, 60_000);
    checkRateLimit('refresh-thanks:user-1', 20, 60_000);
    checkRateLimit('refresh-feedback:user-1', 20, 60_000);
    checkRateLimit('driver-arrived:user-1', 20, 60_000);
    checkRateLimit('looking-pickup:user-1', 20, 60_000);
    checkRateLimit('ready-board:user-1', 20, 60_000);
    checkRateLimit('journey-underway:user-1', 20, 60_000);
    checkRateLimit('arrived-worksite:user-1', 20, 60_000);
    checkRateLimit('journey-complete:user-1', 20, 60_000);
    checkRateLimit('passenger-thanks:user-1', 20, 60_000);
    checkRateLimit('passenger-delayed:user-1', 20, 60_000);
    checkRateLimit('passenger-skip:user-1', 20, 60_000);
    checkRateLimit('driver-delayed:user-1', 20, 60_000);
    checkRateLimit('commute-feedback:user-1', 30, 60_000);

    const snapshot = snapshotUserRateLimits('user-1', 'profile-1');
    const join = snapshot.find((item) => item.key === 'join');
    const telemetry = snapshot.find((item) => item.key === 'telemetry');
    const message = snapshot.find((item) => item.key === 'message');
    const setPassword = snapshot.find((item) => item.key === 'set-password');
    const verifyWorkplaceStart = snapshot.find(
      (item) => item.key === 'verify-workplace-start',
    );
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
    const journeyBackup = snapshot.find((item) => item.key === 'journey-backup');
    const requestCancel = snapshot.find((item) => item.key === 'request-cancel');
    const circleAccept = snapshot.find((item) => item.key === 'circle-accept');
    const circleDecline = snapshot.find((item) => item.key === 'circle-decline');
    const circleLeave = snapshot.find((item) => item.key === 'circle-leave');
    const circlePause = snapshot.find((item) => item.key === 'circle-pause');
    const circleSettings = snapshot.find((item) => item.key === 'circle-settings');
    const costShareApply = snapshot.find((item) => item.key === 'cost-share-apply');
    const backupDriver = snapshot.find((item) => item.key === 'backup-driver');
    const transferOrganiser = snapshot.find((item) => item.key === 'transfer-organiser');
    const pauseParticipation = snapshot.find((item) => item.key === 'pause-participation');
    const notifRead = snapshot.find((item) => item.key === 'notif-read');
    const match = snapshot.find((item) => item.key === 'match');
    const profiles = snapshot.find((item) => item.key === 'profiles');
    const reliability = snapshot.find((item) => item.key === 'reliability');
    const metrics = snapshot.find((item) => item.key === 'metrics');
    const notifList = snapshot.find((item) => item.key === 'notif-list');
    const circlesRead = snapshot.find((item) => item.key === 'circles-read');
    const journeysNext = snapshot.find((item) => item.key === 'journeys-next');
    const requestsMine = snapshot.find((item) => item.key === 'requests-mine');
    const messagesRead = snapshot.find((item) => item.key === 'messages-read');
    const incidentsRead = snapshot.find((item) => item.key === 'incidents-read');
    const moderationRead = snapshot.find((item) => item.key === 'moderation-read');
    const legalHoldsRead = snapshot.find((item) => item.key === 'legal-holds-read');
    const pushRead = snapshot.find((item) => item.key === 'push-read');
    const authRead = snapshot.find((item) => item.key === 'auth-read');
    const telemetryRead = snapshot.find((item) => item.key === 'telemetry-read');
    const validationRead = snapshot.find((item) => item.key === 'validation-read');
    const workplacesRead = snapshot.find((item) => item.key === 'workplaces-read');
    const jobsCatalog = snapshot.find((item) => item.key === 'jobs-catalog');
    const meetingPlaces = snapshot.find((item) => item.key === 'meeting-places');
    const worldCities = snapshot.find((item) => item.key === 'world-cities');
    const locationShare = snapshot.find((item) => item.key === 'location-share');
    const waitingPickup = snapshot.find((item) => item.key === 'waiting-pickup');
    const walkingPickup = snapshot.find((item) => item.key === 'walking-pickup');
    const passengerBoarded = snapshot.find((item) => item.key === 'passenger-boarded');
    const passengerWorksite = snapshot.find((item) => item.key === 'passenger-worksite');
    const passengerDelayed = snapshot.find((item) => item.key === 'passenger-delayed');
    const passengerSkip = snapshot.find((item) => item.key === 'passenger-skip');
    const driverEnroute = snapshot.find((item) => item.key === 'driver-enroute');
    const refreshProgress = snapshot.find((item) => item.key === 'refresh-progress');
    const refreshReadiness = snapshot.find((item) => item.key === 'refresh-readiness');
    const refreshDelay = snapshot.find((item) => item.key === 'refresh-delay');
    const refreshSkip = snapshot.find((item) => item.key === 'refresh-skip');
    const refreshAck = snapshot.find((item) => item.key === 'refresh-ack');
    const refreshThanks = snapshot.find((item) => item.key === 'refresh-thanks');
    const refreshFeedback = snapshot.find((item) => item.key === 'refresh-feedback');
    const driverArrived = snapshot.find((item) => item.key === 'driver-arrived');
    const lookingPickup = snapshot.find((item) => item.key === 'looking-pickup');
    const readyBoard = snapshot.find((item) => item.key === 'ready-board');
    const journeyUnderway = snapshot.find((item) => item.key === 'journey-underway');
    const arrivedWorksite = snapshot.find((item) => item.key === 'arrived-worksite');
    const journeyComplete = snapshot.find((item) => item.key === 'journey-complete');
    const passengerThanks = snapshot.find((item) => item.key === 'passenger-thanks');
    const driverDelayed = snapshot.find((item) => item.key === 'driver-delayed');
    const commuteFeedback = snapshot.find((item) => item.key === 'commute-feedback');

    expect(join?.used).toBe(2);
    expect(join?.remaining).toBe(8);
    expect(telemetry?.used).toBe(1);
    expect(message?.used).toBe(0);
    expect(message?.remaining).toBe(20);
    expect(setPassword?.used).toBe(1);
    expect(setPassword?.remaining).toBe(9);
    expect(verifyWorkplaceStart?.used).toBe(1);
    expect(verifyWorkplaceStart?.remaining).toBe(4);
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
    expect(journeyBackup?.used).toBe(1);
    expect(journeyBackup?.remaining).toBe(9);
    expect(requestCancel?.used).toBe(1);
    expect(requestCancel?.remaining).toBe(19);
    expect(circleAccept?.used).toBe(1);
    expect(circleAccept?.remaining).toBe(19);
    expect(circleDecline?.used).toBe(1);
    expect(circleDecline?.remaining).toBe(19);
    expect(circleLeave?.used).toBe(1);
    expect(circleLeave?.remaining).toBe(9);
    expect(circlePause?.used).toBe(1);
    expect(circlePause?.remaining).toBe(9);
    expect(circleSettings?.used).toBe(1);
    expect(circleSettings?.remaining).toBe(19);
    expect(costShareApply?.used).toBe(1);
    expect(costShareApply?.remaining).toBe(9);
    expect(backupDriver?.used).toBe(1);
    expect(backupDriver?.remaining).toBe(9);
    expect(transferOrganiser?.used).toBe(1);
    expect(transferOrganiser?.remaining).toBe(9);
    expect(pauseParticipation?.used).toBe(1);
    expect(pauseParticipation?.remaining).toBe(19);
    expect(notifRead?.used).toBe(1);
    expect(notifRead?.remaining).toBe(29);
    expect(match?.used).toBe(1);
    expect(match?.remaining).toBe(29);
    expect(profiles?.used).toBe(1);
    expect(profiles?.remaining).toBe(29);
    expect(reliability?.used).toBe(1);
    expect(reliability?.remaining).toBe(29);
    expect(metrics?.used).toBe(1);
    expect(metrics?.remaining).toBe(59);
    expect(notifList?.used).toBe(1);
    expect(notifList?.remaining).toBe(59);
    expect(circlesRead?.used).toBe(1);
    expect(circlesRead?.remaining).toBe(59);
    expect(journeysNext?.used).toBe(1);
    expect(journeysNext?.remaining).toBe(59);
    expect(requestsMine?.used).toBe(1);
    expect(requestsMine?.remaining).toBe(59);
    expect(messagesRead?.used).toBe(1);
    expect(messagesRead?.remaining).toBe(59);
    expect(incidentsRead?.used).toBe(1);
    expect(incidentsRead?.remaining).toBe(59);
    expect(moderationRead?.used).toBe(1);
    expect(moderationRead?.remaining).toBe(59);
    expect(legalHoldsRead?.used).toBe(1);
    expect(legalHoldsRead?.remaining).toBe(59);
    expect(pushRead?.used).toBe(1);
    expect(pushRead?.remaining).toBe(59);
    expect(authRead?.used).toBe(1);
    expect(authRead?.remaining).toBe(59);
    expect(telemetryRead?.used).toBe(1);
    expect(telemetryRead?.remaining).toBe(59);
    expect(validationRead?.used).toBe(1);
    expect(validationRead?.remaining).toBe(59);
    expect(workplacesRead?.used).toBe(1);
    expect(workplacesRead?.remaining).toBe(59);
    expect(jobsCatalog?.used).toBe(1);
    expect(jobsCatalog?.remaining).toBe(59);
    expect(meetingPlaces?.used).toBe(1);
    expect(meetingPlaces?.remaining).toBe(59);
    expect(worldCities?.used).toBe(1);
    expect(worldCities?.remaining).toBe(59);
    expect(locationShare?.used).toBe(1);
    expect(locationShare?.remaining).toBe(29);
    expect(waitingPickup?.used).toBe(1);
    expect(waitingPickup?.remaining).toBe(19);
    expect(walkingPickup?.used).toBe(1);
    expect(walkingPickup?.remaining).toBe(19);
    expect(passengerBoarded?.used).toBe(1);
    expect(passengerBoarded?.remaining).toBe(19);
    expect(passengerWorksite?.used).toBe(1);
    expect(passengerWorksite?.remaining).toBe(19);
    expect(driverEnroute?.used).toBe(1);
    expect(driverEnroute?.remaining).toBe(19);
    expect(refreshProgress?.used).toBe(1);
    expect(refreshProgress?.remaining).toBe(19);
    expect(refreshReadiness?.used).toBe(1);
    expect(refreshReadiness?.remaining).toBe(19);
    expect(refreshDelay?.used).toBe(1);
    expect(refreshDelay?.remaining).toBe(19);
    expect(refreshSkip?.used).toBe(1);
    expect(refreshSkip?.remaining).toBe(19);
    expect(refreshAck?.used).toBe(1);
    expect(refreshAck?.remaining).toBe(19);
    expect(refreshThanks?.used).toBe(1);
    expect(refreshThanks?.remaining).toBe(19);
    expect(refreshFeedback?.used).toBe(1);
    expect(refreshFeedback?.remaining).toBe(19);
    expect(driverArrived?.used).toBe(1);
    expect(driverArrived?.remaining).toBe(19);
    expect(lookingPickup?.used).toBe(1);
    expect(lookingPickup?.remaining).toBe(19);
    expect(readyBoard?.used).toBe(1);
    expect(readyBoard?.remaining).toBe(19);
    expect(journeyUnderway?.used).toBe(1);
    expect(journeyUnderway?.remaining).toBe(19);
    expect(arrivedWorksite?.used).toBe(1);
    expect(journeyComplete?.used).toBe(1);
    expect(passengerThanks?.used).toBe(1);
    expect(arrivedWorksite?.remaining).toBe(19);
    expect(passengerDelayed?.used).toBe(1);
    expect(passengerDelayed?.remaining).toBe(19);
    expect(passengerSkip?.used).toBe(1);
    expect(passengerSkip?.remaining).toBe(19);
    expect(driverDelayed?.used).toBe(1);
    expect(driverDelayed?.remaining).toBe(19);
    expect(commuteFeedback?.used).toBe(1);
    expect(commuteFeedback?.remaining).toBe(29);
    expect(snapshot).toHaveLength(90);
  });

  it('snapshots remaining capacity for known IP policies', () => {
    checkRateLimit('login:127.0.0.1', 20, 60_000);
    checkRateLimit('login:127.0.0.1', 20, 60_000);
    checkRateLimit('workplaces-public:127.0.0.1', 60, 60_000);

    const snapshot = snapshotIpRateLimits('127.0.0.1');
    const login = snapshot.find((item) => item.key === 'login');
    const workplacesPublic = snapshot.find((item) => item.key === 'workplaces-public');
    expect(login?.used).toBe(2);
    expect(login?.remaining).toBe(18);
    expect(workplacesPublic?.used).toBe(1);
    expect(workplacesPublic?.remaining).toBe(59);
    expect(snapshot).toHaveLength(12);
  });
});
