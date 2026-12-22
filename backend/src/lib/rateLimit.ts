import type { Response } from 'express';
import {
  DomainEventSubjectType,
  DomainEventType,
  recordEvent,
} from './audit';

type Bucket = { count: number; resetAt: number };

export type RateLimitAudit = {
  actorUserId?: string | null;
  keyPrefix: string;
};

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

/** Standard HTTP 429 body plus Retry-After header for clients and proxies. */
export async function respondRateLimited(
  res: Response,
  rate: { retryAfterSeconds: number },
  error: string,
  audit?: RateLimitAudit,
): Promise<void> {
  const retryAfterSeconds = Math.max(1, rate.retryAfterSeconds || 60);
  if (audit) {
    const subjectId = audit.actorUserId?.trim() || 'anonymous';
    await recordEvent({
      type: DomainEventType.rate_limit_exceeded,
      actorUserId: audit.actorUserId ?? null,
      subjectType: DomainEventSubjectType.user,
      subjectId,
      payload: {
        keyPrefix: audit.keyPrefix,
        retryAfterSeconds,
      },
    });
  }
  res.setHeader('Retry-After', String(retryAfterSeconds));
  res.status(429).json({ error, retryAfterSeconds });
}

export type RateLimitPolicy = {
  keyPrefix: string;
  limit: number;
  windowMs: number;
  description: string;
};

/** Known per-user policies for facilitator diagnostics (not a security control surface). */
export const USER_RATE_LIMIT_POLICIES: RateLimitPolicy[] = [
  {
    keyPrefix: 'join:',
    limit: 10,
    windowMs: 60_000,
    description: 'Circle join attempts',
  },
  {
    keyPrefix: 'confirm:',
    limit: 30,
    windowMs: 60_000,
    description: 'Journey confirmations',
  },
  {
    keyPrefix: 'pickup-ack:',
    limit: 20,
    windowMs: 60_000,
    description: 'Journey pickup acknowledgements',
  },
  {
    keyPrefix: 'waiting-pickup:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger waiting-at-pickup signals',
  },
  {
    keyPrefix: 'spot-vehicle:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger spotted-vehicle-at-pickup signals',
  },
  {
    keyPrefix: 'walking-pickup:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger on-the-way-to-pickup signals',
  },
  {
    keyPrefix: 'passenger-boarded:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger boarded signals',
  },
  {
    keyPrefix: 'passenger-worksite:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger arrived-at-worksite signals',
  },
  {
    keyPrefix: 'driver-enroute:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver heading-to-pickup signals',
  },
  {
    keyPrefix: 'refresh-progress:',
    limit: 20,
    windowMs: 60_000,
    description: 'Refresh stale trip progress marks',
  },
  {
    keyPrefix: 'refresh-readiness:',
    limit: 20,
    windowMs: 60_000,
    description: 'Refresh stale passenger readiness marks',
  },
  {
    keyPrefix: 'refresh-delay:',
    limit: 20,
    windowMs: 60_000,
    description: 'Refresh stale delay estimates',
  },
  {
    keyPrefix: 'refresh-skip:',
    limit: 20,
    windowMs: 60_000,
    description: 'Refresh stale skip-today marks',
  },
  {
    keyPrefix: 'refresh-ack:',
    limit: 20,
    windowMs: 60_000,
    description: 'Refresh stale pickup acknowledgements',
  },
  {
    keyPrefix: 'refresh-thanks:',
    limit: 20,
    windowMs: 60_000,
    description: 'Refresh stale thank-you marks',
  },
  {
    keyPrefix: 'refresh-feedback:',
    limit: 20,
    windowMs: 60_000,
    description: 'Refresh stale commute feedback marks',
  },
  {
    keyPrefix: 'driver-arrived:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver arrived-at-pickup signals',
  },
  {
    keyPrefix: 'looking-pickup:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver looking-for-passenger-at-pickup signals',
  },
  {
    keyPrefix: 'last-call:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver last-call-at-pickup signals',
  },
  {
    keyPrefix: 'ready-board:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver ready-for-boarding-at-pickup signals',
  },
  {
    keyPrefix: 'journey-underway:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver underway-to-worksite signals',
  },
  {
    keyPrefix: 'arrived-worksite:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver arrived-at-worksite signals',
  },
  {
    keyPrefix: 'journey-complete:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver journey-complete signals',
  },
  {
    keyPrefix: 'passenger-thanks:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger thank-driver and clear-thanks signals',
  },
  {
    keyPrefix: 'passenger-delayed:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger running-late-to-pickup signals',
  },
  {
    keyPrefix: 'passenger-skip:',
    limit: 20,
    windowMs: 60_000,
    description: 'Passenger cannot-make-this-pickup signals',
  },
  {
    keyPrefix: 'driver-delayed:',
    limit: 20,
    windowMs: 60_000,
    description: 'Driver running-late signals',
  },
  {
    keyPrefix: 'commute-feedback:',
    limit: 30,
    windowMs: 60_000,
    description: 'Post-trip peer commute feedback and clear-feedback',
  },
  {
    keyPrefix: 'message:',
    limit: 20,
    windowMs: 60_000,
    description: 'Secure messages',
  },
  {
    keyPrefix: 'telemetry:',
    limit: 30,
    windowMs: 60_000,
    description: 'Client telemetry posts',
  },
  {
    keyPrefix: 'set-password:',
    limit: 10,
    windowMs: 60_000,
    description: 'Password set or change',
  },
  {
    keyPrefix: 'verify-workplace-start:',
    limit: 5,
    windowMs: 60_000,
    description: 'Workplace verification code sends',
  },
  {
    keyPrefix: 'verify-workplace:',
    limit: 10,
    windowMs: 60_000,
    description: 'Workplace verification code confirms',
  },
  {
    keyPrefix: 'social-link:',
    limit: 20,
    windowMs: 60_000,
    description: 'Social provider link attempts',
  },
  {
    keyPrefix: 'social-unlink:',
    limit: 20,
    windowMs: 60_000,
    description: 'Social provider unlink attempts',
  },
  {
    keyPrefix: 'account-export:',
    limit: 5,
    windowMs: 60_000,
    description: 'Account data exports',
  },
  {
    keyPrefix: 'account-delete:',
    limit: 5,
    windowMs: 60_000,
    description: 'Account deletion attempts',
  },
  {
    keyPrefix: 'preferences:',
    limit: 20,
    windowMs: 60_000,
    description: 'Quiet hours preference updates',
  },
  {
    keyPrefix: 'migrate:',
    limit: 10,
    windowMs: 60_000,
    description: 'Local profile migration attempts',
  },
  {
    keyPrefix: 'logout-all:',
    limit: 10,
    windowMs: 60_000,
    description: 'Sign-out-everywhere attempts',
  },
  {
    keyPrefix: 'push-device:',
    limit: 20,
    windowMs: 60_000,
    description: 'Push device register or remove',
  },
  {
    keyPrefix: 'push-test:',
    limit: 10,
    windowMs: 60_000,
    description: 'Facilitator test push sends',
  },
  {
    keyPrefix: 'manual-job:',
    limit: 10,
    windowMs: 60_000,
    description: 'Manual facilitator job runs',
  },
  {
    keyPrefix: 'legal-hold:',
    limit: 10,
    windowMs: 60_000,
    description: 'Legal hold place or release',
  },
  {
    keyPrefix: 'invite-rotate:',
    limit: 10,
    windowMs: 60_000,
    description: 'Workplace invitation code rotations',
  },
  {
    keyPrefix: 'workplace-completed-window:',
    limit: 10,
    windowMs: 60_000,
    description: 'Workplace completed next-journey window updates',
  },
  {
    keyPrefix: 'workplace-archive-window:',
    limit: 10,
    windowMs: 60_000,
    description: 'Workplace completed-journey archive window updates',
  },
  {
    keyPrefix: 'message-report:',
    limit: 20,
    windowMs: 60_000,
    description: 'Message moderation reports',
  },
  {
    keyPrefix: 'moderation-review:',
    limit: 20,
    windowMs: 60_000,
    description: 'Moderation report review or escalate',
  },
  {
    keyPrefix: 'incident-report:',
    limit: 10,
    windowMs: 60_000,
    description: 'Incident report submissions',
  },
  {
    keyPrefix: 'incident-update:',
    limit: 20,
    windowMs: 60_000,
    description: 'Incident status updates',
  },
  {
    keyPrefix: 'validation-session:',
    limit: 10,
    windowMs: 60_000,
    description: 'Validation session recordings',
  },
  {
    keyPrefix: 'validation-session-update:',
    limit: 20,
    windowMs: 60_000,
    description: 'Validation session updates',
  },
  {
    keyPrefix: 'validation-export:',
    limit: 5,
    windowMs: 60_000,
    description: 'Validation pack exports',
  },
  {
    keyPrefix: 'journey-cancel:',
    limit: 10,
    windowMs: 60_000,
    description: 'Journey cancellations',
  },
  {
    keyPrefix: 'journey-backup:',
    limit: 10,
    windowMs: 60_000,
    description: 'Journey backup nominations',
  },
  {
    keyPrefix: 'request-cancel:',
    limit: 20,
    windowMs: 60_000,
    description: 'Join request cancellations',
  },
  {
    keyPrefix: 'circle-accept:',
    limit: 20,
    windowMs: 60_000,
    description: 'Circle join request accepts',
  },
  {
    keyPrefix: 'circle-decline:',
    limit: 20,
    windowMs: 60_000,
    description: 'Circle join request declines',
  },
  {
    keyPrefix: 'circle-leave:',
    limit: 10,
    windowMs: 60_000,
    description: 'Circle leave attempts',
  },
  {
    keyPrefix: 'circle-pause:',
    limit: 10,
    windowMs: 60_000,
    description: 'Circle pause or resume',
  },
  {
    keyPrefix: 'circle-settings:',
    limit: 20,
    windowMs: 60_000,
    description: 'Circle settings updates',
  },
  {
    keyPrefix: 'circle-pickup-stops:',
    limit: 20,
    windowMs: 60_000,
    description: 'Circle public pickup stop updates',
  },
  {
    keyPrefix: 'circle-my-pickup-stop:',
    limit: 20,
    windowMs: 60_000,
    description: 'Member public pickup stop choice',
  },
  {
    keyPrefix: 'cost-share-apply:',
    limit: 10,
    windowMs: 60_000,
    description: 'Circle cost-share apply',
  },
  {
    keyPrefix: 'backup-driver:',
    limit: 10,
    windowMs: 60_000,
    description: 'Circle backup driver nomination',
  },
  {
    keyPrefix: 'transfer-organiser:',
    limit: 10,
    windowMs: 60_000,
    description: 'Circle organiser transfer',
  },
  {
    keyPrefix: 'pause-participation:',
    limit: 20,
    windowMs: 60_000,
    description: 'Membership pause participation',
  },
  {
    keyPrefix: 'notif-read:',
    limit: 30,
    windowMs: 60_000,
    description: 'Notification mark-read',
  },
  {
    keyPrefix: 'match:',
    limit: 30,
    windowMs: 60_000,
    description: 'Match ranking and explain',
  },
  {
    keyPrefix: 'profiles:',
    limit: 30,
    windowMs: 60_000,
    description: 'Colleague profile directory',
  },
  {
    keyPrefix: 'reliability:',
    limit: 30,
    windowMs: 60_000,
    description: 'Reliability profile reads',
  },
  {
    keyPrefix: 'metrics:',
    limit: 60,
    windowMs: 60_000,
    description: 'Facilitator metrics and audit reads',
  },
  {
    keyPrefix: 'notif-list:',
    limit: 60,
    windowMs: 60_000,
    description: 'Notification inbox list',
  },
  {
    keyPrefix: 'circles-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Circle list and detail reads',
  },
  {
    keyPrefix: 'journeys-next:',
    limit: 60,
    windowMs: 60_000,
    description: 'Next journey reads',
  },
  {
    keyPrefix: 'journeys-recent:',
    limit: 60,
    windowMs: 60_000,
    description: 'Recent journey history reads',
  },
  {
    keyPrefix: 'journeys-detail:',
    limit: 60,
    windowMs: 60_000,
    description: 'Journey detail reads',
  },
  {
    keyPrefix: 'requests-mine:',
    limit: 60,
    windowMs: 60_000,
    description: 'Request inbox reads',
  },
  {
    keyPrefix: 'messages-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Circle message inbox reads',
  },
  {
    keyPrefix: 'incidents-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Incident queue reads',
  },
  {
    keyPrefix: 'moderation-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Moderation queue reads',
  },
  {
    keyPrefix: 'legal-holds-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Legal hold list reads',
  },
  {
    keyPrefix: 'push-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Push provider, device and delivery reads',
  },
  {
    keyPrefix: 'auth-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Account session and preference reads',
  },
  {
    keyPrefix: 'telemetry-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Telemetry event, trace and attestation reads',
  },
  {
    keyPrefix: 'validation-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Validation pack checklist, session and summary reads',
  },
  {
    keyPrefix: 'workplaces-read:',
    limit: 60,
    windowMs: 60_000,
    description: 'Workplace membership and invitation reads',
  },
  {
    keyPrefix: 'jobs-catalog:',
    limit: 60,
    windowMs: 60_000,
    description: 'Manual job catalogue reads',
  },
  {
    keyPrefix: 'meeting-places:',
    limit: 60,
    windowMs: 60_000,
    description: 'Public meeting-place catalogue searches',
  },
  {
    keyPrefix: 'world-cities:',
    limit: 60,
    windowMs: 60_000,
    description: 'Worldwide city catalogue and nearest-city lookups',
  },
  {
    keyPrefix: 'location-share:',
    limit: 30,
    windowMs: 60_000,
    description: 'Journey-only approximate location share updates',
  },
];

/** Known per-IP policies for facilitator diagnostics (not a security control surface). */
export const IP_RATE_LIMIT_POLICIES: RateLimitPolicy[] = [
  {
    keyPrefix: 'register:',
    limit: 10,
    windowMs: 60_000,
    description: 'Full registration attempts',
  },
  {
    keyPrefix: 'register-account:',
    limit: 10,
    windowMs: 60_000,
    description: 'Lightweight account registration attempts',
  },
  {
    keyPrefix: 'invite-resolve:',
    limit: 20,
    windowMs: 60_000,
    description: 'Invitation code lookups',
  },
  {
    keyPrefix: 'login:',
    limit: 20,
    windowMs: 60_000,
    description: 'Sign-in attempts',
  },
  {
    keyPrefix: 'auth-status:',
    limit: 60,
    windowMs: 60_000,
    description: 'Auth provider status reads',
  },
  {
    keyPrefix: 'oidc-start:',
    limit: 20,
    windowMs: 60_000,
    description: 'Workplace SSO start attempts',
  },
  {
    keyPrefix: 'oidc-callback:',
    limit: 20,
    windowMs: 60_000,
    description: 'Workplace SSO callback attempts',
  },
  {
    keyPrefix: 'social-oauth-start:',
    limit: 20,
    windowMs: 60_000,
    description: 'Social sign-in start attempts',
  },
  {
    keyPrefix: 'social-oauth:',
    limit: 20,
    windowMs: 60_000,
    description: 'Social sign-in callback attempts',
  },
  {
    keyPrefix: 'refresh:',
    limit: 30,
    windowMs: 60_000,
    description: 'Token refresh attempts',
  },
  {
    keyPrefix: 'logout:',
    limit: 30,
    windowMs: 60_000,
    description: 'Sign-out attempts',
  },
  {
    keyPrefix: 'workplaces-public:',
    limit: 60,
    windowMs: 60_000,
    description: 'Public workplace catalogue reads',
  },
];

type RateLimitSnapshotRow = {
  key: string;
  description: string;
  limit: number;
  windowMs: number;
  used: number;
  remaining: number;
  resetsInSeconds: number;
};

function snapshotPolicies(
  policies: RateLimitPolicy[],
  suffix: string,
): RateLimitSnapshotRow[] {
  const now = Date.now();
  return policies.map((policy) => {
    const key = `${policy.keyPrefix}${suffix}`;
    const bucket = buckets.get(key);
    const active = bucket && bucket.resetAt > now ? bucket : null;
    const used = active?.count ?? 0;
    return {
      key: policy.keyPrefix.replace(/:$/, ''),
      description: policy.description,
      limit: policy.limit,
      windowMs: policy.windowMs,
      used,
      remaining: Math.max(0, policy.limit - used),
      resetsInSeconds: active
        ? Math.max(0, Math.ceil((active.resetAt - now) / 1000))
        : 0,
    };
  });
}

export function snapshotUserRateLimits(
  userId: string,
  profileId?: string,
): RateLimitSnapshotRow[] {
  return USER_RATE_LIMIT_POLICIES.map((policy) => {
    const suffix = policy.keyPrefix === 'message:' && profileId
      ? profileId
      : userId;
    return snapshotPolicies([policy], suffix)[0];
  });
}

/** In-process per-IP remaining counters for facilitator diagnosis. */
export function snapshotIpRateLimits(ip: string): RateLimitSnapshotRow[] {
  return snapshotPolicies(IP_RATE_LIMIT_POLICIES, ip);
}

/** Test helper to clear buckets between suites. */
export function resetRateLimits() {
  buckets.clear();
}
