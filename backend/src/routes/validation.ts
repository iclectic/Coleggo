import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/sessions', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    participantAlias: z.string().min(2).max(64),
    device: z.string().max(64).optional(),
    taskOutcomes: z.record(z.string()),
    observations: z.string().max(4000).optional(),
    severity: z.enum(['critical', 'high', 'medium', 'low']).optional(),
    recommendedAction: z.string().max(1000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid validation session' });
    return;
  }
  const session = await prisma.validationSession.create({
    data: {
      facilitatorUserId: req.userId,
      participantAlias: parsed.data.participantAlias,
      device: parsed.data.device,
      taskOutcomes: parsed.data.taskOutcomes,
      observations: parsed.data.observations,
      severity: parsed.data.severity,
      recommendedAction: parsed.data.recommendedAction,
    },
  });
  res.status(201).json({ session });
});

router.get('/sessions', requireAuth, async (_req: AuthRequest, res) => {
  const sessions = await prisma.validationSession.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ sessions });
});

export default router;
