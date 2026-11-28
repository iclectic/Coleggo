import { MembershipRole, RequestStatus } from '@prisma/client';
import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/** Pending join requests for circles the user organises, plus their own requests. */
router.get('/mine', requireAuth, async (req: AuthRequest, res) => {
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
      isOwnRequest: request.requesterId === req.userId,
    })),
  });
});

export default router;
