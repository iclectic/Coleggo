import { MessageDeliveryState, ModerationReportStatus } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import { assertDeliveryTransition } from '../lib/deliveryStates';
import { withIdempotency } from '../lib/idempotency';
import { assertModerationTransition } from '../lib/moderationStates';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { prisma } from '../lib/prisma';
import { paramId, requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/** Facilitator queue of message moderation reports for the caller's worksite. */
router.get('/reports', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`moderation-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many moderation queue reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'moderation-read' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'submitted';
  const reports = await prisma.messageModerationReport.findMany({
    where: {
      ...(statusFilter === 'all'
        ? {}
        : {
            status: statusFilter as ModerationReportStatus,
          }),
      message: {
        thread: {
          circle: { worksiteId: profile.worksiteId },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      message: {
        include: {
          thread: {
            include: {
              circle: true,
            },
          },
        },
      },
    },
  });

  res.json({
    statusFilter,
    count: reports.length,
    note:
      'Prototype moderation queue for Circle messages. Review does not verify character; it only tracks reporting outcomes.',
    reports: reports.map((report) => ({
      id: report.id,
      status: report.status,
      reason: report.reason,
      createdAt: report.createdAt,
      resolvedAt: report.resolvedAt,
      messageId: report.messageId,
      messagePreview: report.message.body.slice(0, 160),
      deliveryState: report.message.deliveryState,
      circleId: report.message.thread.circleId,
      circleName: report.message.thread.circle.name,
    })),
  });
});

router.patch('/reports/:id', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`moderation-review:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many moderation review attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'moderation-review' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const schema = z.object({
    status: z.nativeEnum(ModerationReportStatus).refine(
      (status) => status !== ModerationReportStatus.submitted,
      { message: 'Cannot set status back to submitted' },
    ),
    note: z.string().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid moderation update' });
    return;
  }

  const existing = await prisma.messageModerationReport.findUnique({
    where: { id },
    include: {
      message: {
        include: {
          thread: { include: { circle: true } },
        },
      },
    },
  });
  if (!existing) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile || existing.message.thread.circle.worksiteId !== profile.worksiteId) {
    res.status(403).json({ error: 'Report is outside your worksite' });
    return;
  }

  try {
    assertModerationTransition(existing.status, parsed.data.status);
  } catch {
    res.status(409).json({
      error: `Cannot move moderation report from ${existing.status} to ${parsed.data.status}.`,
    });
    return;
  }

  const resolvedAt = parsed.data.status === ModerationReportStatus.escalated
    ? null
    : new Date();
  const report = await prisma.messageModerationReport.update({
    where: { id },
    data: {
      status: parsed.data.status,
      resolvedAt,
    },
  });

  const nextDelivery = parsed.data.status === ModerationReportStatus.escalated
    ? MessageDeliveryState.removed
    : MessageDeliveryState.stored;
  try {
    assertDeliveryTransition(existing.message.deliveryState, nextDelivery);
  } catch {
    res.status(409).json({
      error: `Cannot move message delivery from ${existing.message.deliveryState} to ${nextDelivery}.`,
    });
    return;
  }
  await prisma.message.update({
    where: { id: report.messageId },
    data: { deliveryState: nextDelivery },
  });

  await recordEvent({
    type: parsed.data.status === ModerationReportStatus.escalated
      ? 'moderation_escalated'
      : 'moderation_reviewed',
    actorUserId: req.userId,
    subjectType: 'message_moderation_report',
    subjectId: report.id,
    payload: {
      status: report.status,
      messageId: report.messageId,
      deliveryState: nextDelivery,
      note: parsed.data.note ?? null,
    },
  });

  res.json({ report, messageDeliveryState: nextDelivery });
});

export default router;
