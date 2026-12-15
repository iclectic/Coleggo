import { Router } from 'express';
import { recordEvent } from '../lib/audit';
import { buildCapacityHints } from '../lib/capacityHints';
import {
  loadWorksiteEfficiency,
  renderEfficiencyMarkdown,
} from '../lib/efficiencyReport';
import { prisma } from '../lib/prisma';
import {
  checkRateLimit,
  respondRateLimited,
  snapshotIpRateLimits,
  snapshotUserRateLimits,
} from '../lib/rateLimit';
import { getSloSnapshot } from '../lib/requestMetrics';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

async function allowMetrics(
  req: AuthRequest,
  res: import('express').Response,
): Promise<boolean> {
  const rate = checkRateLimit(`metrics:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many metrics requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'metrics' },
    );
    return false;
  }
  return true;
}

/** Efficiency SLIs for the authenticated user's worksite (employer-safe aggregates). */
router.get('/efficiency', requireAuth, async (req: AuthRequest, res) => {
  if (!(await allowMetrics(req, res))) return;
  const payload = await loadWorksiteEfficiency(req.userId!);
  if (!payload) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  await recordEvent({
    type: 'metrics_efficiency_viewed',
    actorUserId: req.userId,
    subjectType: 'worksite',
    subjectId: payload.worksiteId,
    payload: { activeCircles: payload.metrics.activeCircles },
  });

  res.json(payload);
});

/** Markdown or JSON export of employer-safe efficiency metrics. */
router.get('/efficiency/export', requireAuth, async (req: AuthRequest, res) => {
  if (!(await allowMetrics(req, res))) return;
  const payload = await loadWorksiteEfficiency(req.userId!);
  if (!payload) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  await recordEvent({
    type: 'metrics_efficiency_exported',
    actorUserId: req.userId,
    subjectType: 'worksite',
    subjectId: payload.worksiteId,
    payload: { format: String(req.query.format ?? 'markdown') },
  });

  const format = String(req.query.format ?? 'markdown');
  if (format === 'json') {
    res.json({
      exportedAt: new Date().toISOString(),
      ...payload,
    });
    return;
  }

  res.type('text/markdown').send(renderEfficiencyMarkdown(payload));
});

/** Organiser-facing capacity hints for the authenticated user's worksite. */
router.get('/capacity-hints', requireAuth, async (req: AuthRequest, res) => {
  if (!(await allowMetrics(req, res))) return;
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const circles = await prisma.commuteCircle.findMany({
    where: { worksiteId: profile.worksiteId, state: { in: ['active', 'full', 'paused'] } },
    include: {
      memberships: { include: { profile: { select: { corridor: true } } } },
    },
  });
  const worksiteProfiles = await prisma.profile.findMany({
    where: { worksiteId: profile.worksiteId },
    select: { corridor: true, days: true },
  });
  const capacityHints = buildCapacityHints({
    profiles: worksiteProfiles,
    circles: circles.map((circle) => {
      const corridors = circle.memberships.map((member) => member.profile.corridor);
      const corridorHint =
        corridors.sort(
          (a, b) =>
            corridors.filter((value) => value === b).length -
            corridors.filter((value) => value === a).length,
        )[0] ?? null;
      return {
        corridorHint,
        days: circle.days,
        seats: circle.seats,
      };
    }),
  });

  await recordEvent({
    type: 'metrics_capacity_hints_viewed',
    actorUserId: req.userId,
    subjectType: 'worksite',
    subjectId: profile.worksiteId,
    payload: { hintCount: capacityHints.length },
  });

  res.json({
    worksiteId: profile.worksiteId,
    hintCount: capacityHints.length,
    capacityHints,
    note:
      capacityHints.length === 0
        ? 'No under-served corridors right now. Seat supply covers weekday demand for known corridors.'
        : 'Employer-safe corridor gaps. Individual home locations are never shown.',
  });
});

/** Rolling in-process API latency / error-budget snapshot for staging on-call. */
router.get('/slo', requireAuth, async (req: AuthRequest, res) => {
  if (!(await allowMetrics(req, res))) return;
  res.json({ slo: getSloSnapshot() });
});

/** In-process per-user and per-IP rate-limit remaining for facilitator diagnosis. */
router.get('/rate-limits', requireAuth, async (req: AuthRequest, res) => {
  if (!(await allowMetrics(req, res))) return;
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    select: { id: true },
  });
  res.json({
    note:
      'In-process staging counters only. Not a cross-instance production quota dashboard.',
    limits: snapshotUserRateLimits(req.userId!, profile?.id),
    ipLimits: snapshotIpRateLimits(req.ip ?? 'unknown'),
  });
});

/** Recent domain audit events for the authenticated actor (on-call diagnosis). */
router.get('/audit-events', requireAuth, async (req: AuthRequest, res) => {
  if (!(await allowMetrics(req, res))) return;
  const events = await prisma.domainEvent.findMany({
    where: { actorUserId: req.userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ events });
});

export default router;
