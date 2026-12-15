import {
  NotificationPriority,
  NotificationType,
  PushPlatform,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import { notifyUser } from '../lib/notifyUser';
import { prisma } from '../lib/prisma';
import {
  getPushDeliveryProvider,
  getPushProviderStatus,
} from '../lib/pushDelivery';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/** Last four characters only; never store the raw push token in audit payloads. */
function tokenSuffix(token: string): string {
  return token.slice(-4);
}

router.get('/provider', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`push-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many push status reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'push-read' },
    );
    return;
  }
  res.json(getPushProviderStatus());
});

router.post('/devices', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`push-device:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many push device updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'push-device' },
    );
    return;
  }
  const schema = z.object({
    token: z.string().min(8).max(512),
    platform: z.nativeEnum(PushPlatform),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid device token' });
    return;
  }
  const existing = await prisma.devicePushToken.findUnique({
    where: {
      userId_token: {
        userId: req.userId!,
        token: parsed.data.token,
      },
    },
    select: { id: true },
  });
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
  await recordEvent({
    type: 'push_device_registered',
    actorUserId: req.userId,
    subjectType: 'user',
    subjectId: req.userId!,
    payload: {
      deviceId: device.id,
      platform: device.platform,
      created: !existing,
      // Do not store the raw push token in the audit trail.
      tokenSuffix: tokenSuffix(parsed.data.token),
    },
  });
  res.status(201).json({ device });
});

router.get('/devices', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`push-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many push status reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'push-read' },
    );
    return;
  }
  const devices = await prisma.devicePushToken.findMany({
    where: { userId: req.userId },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      token: true,
      platform: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  res.json({ devices });
});

router.delete('/devices/:token', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`push-device:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many push device updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'push-device' },
    );
    return;
  }
  const token = String(req.params.token);
  const existing = await prisma.devicePushToken.findFirst({
    where: { userId: req.userId, token },
    select: { id: true, platform: true },
  });
  await prisma.devicePushToken.deleteMany({
    where: { userId: req.userId, token },
  });
  if (existing) {
    await recordEvent({
      type: 'push_device_removed',
      actorUserId: req.userId,
      subjectType: 'user',
      subjectId: req.userId!,
      payload: {
        deviceId: existing.id,
        platform: existing.platform,
        // Do not store the raw push token in the audit trail.
        tokenSuffix: tokenSuffix(token),
      },
    });
  }
  res.status(204).send();
});

/** Staging/test inspection of the mock push provider log. */
router.get('/deliveries', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`push-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many push status reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'push-read' },
    );
    return;
  }
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PUSH_INSPECTION !== 'true') {
    res.status(403).json({ error: 'Push delivery inspection is disabled in production' });
    return;
  }
  const mine = String(req.query.mine ?? 'false') === 'true';
  const deliveries = getPushDeliveryProvider()
    .listDeliveries()
    .filter((item) => (mine ? item.userId === req.userId : true))
    .reverse();
  res.json({
    deliveries,
    provider: getPushDeliveryProvider().name,
    status: getPushProviderStatus(),
  });
});

/** Trigger a mock notification so facilitators can inspect quiet-hours deferral. */
router.post('/test', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`push-test:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many test push attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'push-test' },
    );
    return;
  }
  const schema = z.object({
    title: z.string().min(3).max(120).default('Coleggo test push'),
    body: z.string().min(3).max(500).default('Mock push delivery for pilot inspection.'),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid test push payload' });
    return;
  }
  const notification = await notifyUser({
    userId: req.userId!,
    type: NotificationType.system,
    title: parsed.data.title,
    body: parsed.data.body,
    priority: NotificationPriority.normal,
  });
  const latest = getPushDeliveryProvider()
    .listDeliveries()
    .filter((item) => item.userId === req.userId)
    .at(-1);
  await recordEvent({
    type: 'push_test_sent',
    actorUserId: req.userId,
    subjectType: 'user',
    subjectId: req.userId!,
    payload: {
      notificationId: notification.id,
      notificationType: notification.type,
      provider: getPushDeliveryProvider().name,
      quietHoursDeferred: Boolean(latest?.quietHoursDeferred),
      // Do not store test push title/body text in the audit trail.
      titleLength: parsed.data.title.length,
      bodyLength: parsed.data.body.length,
    },
  });
  res.status(201).json({
    notification: { id: notification.id, type: notification.type },
    delivery: latest ?? null,
  });
});

export default router;
