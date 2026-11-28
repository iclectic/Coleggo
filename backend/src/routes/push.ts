import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { getPushDeliveryProvider } from '../lib/pushDelivery';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/devices', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    token: z.string().min(8).max(512),
    platform: z.enum(['ios', 'android', 'web', 'mock']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid device token' });
    return;
  }
  const device = await prisma.devicePushToken.upsert({
    where: {
      userId_token: {
        userId: req.userId!,
        token: parsed.data.token,
      },
    },
    create: {
      userId: req.userId!,
      token: parsed.data.token,
      platform: parsed.data.platform,
    },
    update: {
      platform: parsed.data.platform,
    },
  });
  res.status(201).json({ device });
});

/** Staging/test inspection of the mock push provider log. */
router.get('/deliveries', requireAuth, async (_req: AuthRequest, res) => {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PUSH_INSPECTION !== 'true') {
    res.status(403).json({ error: 'Push delivery inspection is disabled in production' });
    return;
  }
  res.json({ deliveries: getPushDeliveryProvider().listDeliveries() });
});

export default router;
