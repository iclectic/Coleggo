import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { applyRetention } from '../lib/jobs/applyRetention';
import { advanceConfirmationWindows } from '../lib/jobs/confirmationWindows';
import { archiveCompletedJourneys } from '../lib/jobs/archiveCompletedJourneys';
import { expireCommuteFeedback } from '../lib/jobs/expireCommuteFeedback';
import { expireDelaySignals } from '../lib/jobs/expireDelaySignals';
import { expirePendingRequests } from '../lib/jobs/expireRequests';
import { expireSkipSignals } from '../lib/jobs/expireSkipSignals';
import { expireThanksSignals } from '../lib/jobs/expireThanksSignals';
import { generateUpcomingJourneys } from '../lib/jobs/generateJourneys';
import { pauseUnverifiedMemberships } from '../lib/jobs/pauseUnverifiedMemberships';
import { remindPendingFeedback } from '../lib/jobs/remindPendingFeedback';
import { remindPendingThanks } from '../lib/jobs/remindPendingThanks';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

function manualJobsAllowed(res: import('express').Response): boolean {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MANUAL_JOBS !== 'true') {
    res.status(403).json({ error: 'Manual jobs are disabled in production' });
    return false;
  }
  return true;
}

async function checkManualJobRate(
  req: AuthRequest,
  res: import('express').Response,
): Promise<boolean> {
  const rate = checkRateLimit(`manual-job:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many manual job runs. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'manual-job' },
    );
    return false;
  }
  return true;
}

/**
 * Manual job triggers for staging/dev and integration tests.
 * In production these should run from a scheduler, not public clients.
 */
router.get('/catalog', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`jobs-catalog:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many job catalogue reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'jobs-catalog' },
    );
    return;
  }
  const allowed =
    process.env.NODE_ENV !== 'production' || process.env.ALLOW_MANUAL_JOBS === 'true';
  res.json({
    allowed,
    note: allowed
      ? 'Manual jobs are available in this environment. Production should schedule these instead.'
      : 'Manual jobs are disabled in production unless ALLOW_MANUAL_JOBS=true.',
    jobs: [
      {
        id: 'generate-journeys',
        path: '/jobs/generate-journeys',
        title: 'Generate upcoming journeys',
        description: 'Create journey occurrences for active Circles over the next fortnight.',
      },
      {
        id: 'advance-confirmation-windows',
        path: '/jobs/advance-confirmation-windows',
        title: 'Advance confirmation windows',
        description:
          'Open confirmation for near-term journeys, remind circle members, and mark unresolved past journeys as missed.',
      },
      {
        id: 'expire-requests',
        path: '/jobs/expire-requests',
        title: 'Expire pending requests',
        description:
          'Mark stale pending commute requests as expired and notify requesters.',
      },
      {
        id: 'expire-commute-feedback',
        path: '/jobs/expire-commute-feedback',
        title: 'Expire commute feedback',
        description:
          'Purge peer commute feedback tags once their UTC working day has ended.',
      },
      {
        id: 'expire-thanks-signals',
        path: '/jobs/expire-thanks-signals',
        title: 'Expire thank-you signals',
        description:
          'Clear passenger thank-you marks once their UTC working day has ended.',
      },
      {
        id: 'remind-pending-thanks',
        path: '/jobs/remind-pending-thanks',
        title: 'Remind pending thank-yous',
        description:
          'Remind eligible passengers to thank the driver after commute complete.',
      },
      {
        id: 'remind-pending-feedback',
        path: '/jobs/remind-pending-feedback',
        title: 'Remind pending peer feedback',
        description:
          'Remind colleagues with pending peer feedback after worksite arrival.',
      },
      {
        id: 'archive-completed-journeys',
        path: '/jobs/archive-completed-journeys',
        title: 'Archive completed journeys',
        description:
          'Archive completed journeys once their workplace archive-window hours elapse.',
      },
      {
        id: 'expire-delay-signals',
        path: '/jobs/expire-delay-signals',
        title: 'Expire delay signals',
        description:
          'Clear driver and passenger delay marks once their UTC working day has ended.',
      },
      {
        id: 'expire-skip-signals',
        path: '/jobs/expire-skip-signals',
        title: 'Expire skip-today signals',
        description:
          'Clear skip-today marks once their UTC working day has ended.',
      },
      {
        id: 'apply-retention',
        path: '/jobs/apply-retention',
        title: 'Apply retention',
        description: 'Purge aged moderation, idempotency and removed-message records.',
      },
      {
        id: 'pause-unverified-memberships',
        path: '/jobs/pause-unverified-memberships',
        title: 'Pause unverified memberships',
        description:
          'Pause Circle participation for colleagues whose workplace verification has lapsed.',
      },
    ],
  });
});

router.post('/generate-journeys', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await generateUpcomingJourneys(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/advance-confirmation-windows', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await advanceConfirmationWindows(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/apply-retention', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await applyRetention(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/expire-requests', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await expirePendingRequests(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/expire-commute-feedback', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await expireCommuteFeedback(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/expire-thanks-signals', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await expireThanksSignals(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/remind-pending-thanks', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await remindPendingThanks(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/remind-pending-feedback', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await remindPendingFeedback(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/archive-completed-journeys', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await archiveCompletedJourneys(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/expire-delay-signals', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await expireDelaySignals(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/expire-skip-signals', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await expireSkipSignals(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

router.post('/pause-unverified-memberships', requireAuth, async (req: AuthRequest, res) => {
  if (!manualJobsAllowed(res)) return;
  if (!(await checkManualJobRate(req, res))) return;
  const result = await pauseUnverifiedMemberships(prisma, {
    actorUserId: req.userId ?? null,
  });
  res.json(result);
});

export default router;
