import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import { withIdempotency } from '../lib/idempotency';
import { prisma } from '../lib/prisma';
import { paramId, requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/** Worksite-scoped incident queue for facilitators. */
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'submitted';
  const incidents = await prisma.incidentReport.findMany({
    where: {
      ...(statusFilter === 'all' ? {} : { status: statusFilter }),
      circle: { worksiteId: profile.worksiteId },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      circle: { select: { id: true, name: true } },
    },
  });
  res.json({
    statusFilter,
    count: incidents.length,
    note:
      'Workplace commuting safety follow-up only. Coleggo does not verify licences, insurance or character.',
    incidents: incidents.map((incident) => ({
      id: incident.id,
      status: incident.status,
      category: incident.category,
      summary: incident.summary,
      journeyId: incident.journeyId,
      createdAt: incident.createdAt,
      circleId: incident.circleId,
      circleName: incident.circle.name,
    })),
  });
});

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

router.patch('/:id', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const schema = z.object({
    status: z.enum(['submitted', 'acknowledged', 'resolved', 'escalated']),
    note: z.string().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid incident update' });
    return;
  }

  const existing = await prisma.incidentReport.findUnique({
    where: { id },
    include: { circle: true },
  });
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }

  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile || existing.circle.worksiteId !== profile.worksiteId) {
    res.status(403).json({ error: 'Incident is outside your worksite' });
    return;
  }

  const incident = await prisma.incidentReport.update({
    where: { id },
    data: { status: parsed.data.status },
  });

  await recordEvent({
    type: 'incident.updated',
    actorUserId: req.userId,
    subjectType: 'incident',
    subjectId: incident.id,
    payload: {
      status: incident.status,
      circleId: incident.circleId,
      note: parsed.data.note ?? null,
    },
  });

  res.json({ incident });
});

export default router;
