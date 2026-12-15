import {
  MembershipRole,
  NotificationPriority,
  NotificationType,
  RequestStatus,
} from '@prisma/client';
import { Router } from 'express';
import { recordEvent } from '../lib/audit';
import { withIdempotency } from '../lib/idempotency';
import { notifyUser } from '../lib/notifyUser';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { prisma } from '../lib/prisma';
import { requestExpiresAt } from '../lib/requestExpiry';
import { assertRequestTransition } from '../lib/requestStates';
import { paramId, requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/** Pending join requests for circles the user organises, plus their own requests. */
router.get('/mine', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`requests-mine:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many request inbox reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'requests-mine' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const organised = await prisma.circleMembership.findMany({
    where: {
      profileId: profile.id,
      role: { in: [MembershipRole.organiser, MembershipRole.driver] },
    },
    select: { circleId: true },
  });
  const organisedIds = organised.map((item) => item.circleId);

  const requests = await prisma.commuteRequest.findMany({
    where: {
      OR: [
        { requesterId: req.userId },
        { circleId: { in: organisedIds }, status: RequestStatus.pending },
      ],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      requester: { include: { profile: true } },
      circle: true,
    },
    take: 100,
  });

  res.json({
    requests: requests.map((request) => ({
      id: request.id,
      circleId: request.circleId,
      circleName: request.circle.name,
      requesterId: request.requesterId,
      requesterProfileId: request.requester.profile?.id ?? null,
      requesterFirstName: request.requester.profile?.firstName ?? 'Colleague',
      requesterInitials: request.requester.profile?.initials ?? 'CO',
      type: request.type,
      status: request.status,
      message: request.message,
      createdAt: request.createdAt,
      expiresAt: requestExpiresAt(request.createdAt),
      isOwnRequest: request.requesterId === req.userId,
    })),
  });
});

/** Requester cancels their own pending join request. */
router.post('/:id/cancel', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`request-cancel:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many request cancellations. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'request-cancel' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const existing = await prisma.commuteRequest.findUnique({
    where: { id },
    include: {
      circle: true,
      requester: { include: { profile: { select: { firstName: true } } } },
    },
  });
  if (!existing) {
    res.status(404).json({ error: 'Request not found' });
    return;
  }
  if (existing.requesterId !== req.userId) {
    res.status(403).json({ error: 'Only the requester can cancel this request' });
    return;
  }
  if (existing.status !== RequestStatus.pending) {
    res.status(409).json({
      error: `Cannot cancel a request that is ${existing.status}.`,
    });
    return;
  }
  assertRequestTransition(existing.status, RequestStatus.cancelled);
  const request = await prisma.commuteRequest.update({
    where: { id },
    data: { status: RequestStatus.cancelled },
  });
  await recordEvent({
    type: 'request_cancelled',
    actorUserId: req.userId,
    subjectType: 'commuteRequest',
    subjectId: request.id,
    payload: { circleId: existing.circleId },
  });
  const organisers = await prisma.circleMembership.findMany({
    where: {
      circleId: existing.circleId,
      role: { in: [MembershipRole.organiser, MembershipRole.driver] },
    },
    include: { profile: { select: { userId: true } } },
  });
  const requesterName = existing.requester.profile?.firstName ?? 'A colleague';
  for (const organiser of organisers) {
    if (organiser.profile.userId === req.userId) continue;
    await notifyUser({
      userId: organiser.profile.userId,
      type: NotificationType.joinRequest,
      title: 'Join request cancelled',
      body: `${requesterName} withdrew their request to join ${existing.circle.name}.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    request: {
      ...request,
      expiresAt: requestExpiresAt(request.createdAt),
    },
  });
});

export default router;
