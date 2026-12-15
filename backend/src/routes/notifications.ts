import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { paramId, requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`notif-list:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many notification list requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'notif-list' },
    );
    return;
  }
  const notifications = await prisma.notification.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ notifications });
});

router.post('/read-all', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`notif-read:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many notification updates. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'notif-read' },
    );
    return;
  }
  await prisma.notification.updateMany({
    where: { userId: req.userId, read: false },
    data: { read: true },
  });
  res.json({ success: true });
});

router.post('/:id/read', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`notif-read:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many notification updates. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'notif-read' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const notification = await prisma.notification.update({
    where: { id, userId: req.userId },
    data: { read: true },
  });
  res.json({ notification });
});

export default router;
