import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import { withIdempotency } from '../lib/idempotency';
import { prisma } from '../lib/prisma';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const schema = z.object({
    circleId: z.string().min(1),
    journeyId: z.string().optional(),
    category: z.enum(['safety', 'conduct', 'reliability', 'other']),
    summary: z.string().min(10).max(2000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid incident report' });
    return;
  }
  const membership = await prisma.circleMembership.findFirst({
    where: {
      circleId: parsed.data.circleId,
      profile: { userId: req.userId },
    },
  });
  if (!membership) {
    res.status(403).json({ error: 'Only circle members can report incidents' });
    return;
  }
  const incident = await prisma.incidentReport.create({
    data: {
      circleId: parsed.data.circleId,
      reporterId: req.userId!,
      journeyId: parsed.data.journeyId,
      category: parsed.data.category,
      summary: parsed.data.summary,
    },
  });
  await recordEvent({
    type: 'incident.reported',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: parsed.data.circleId,
    payload: { incidentId: incident.id, category: incident.category },
  });
  res.status(201).json({
    incident,
    notice: 'This report is for workplace commuting safety follow-up. Coleggo does not verify licences, insurance or character.',
  });
});

export default router;
