import { LegalHoldScope } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { canManageLegalHolds } from '../lib/workplaceAccess';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

const placeBodySchema = z
  .object({
    scope: z.nativeEnum(LegalHoldScope),
    subjectId: z.string().min(1).nullable().optional(),
    reason: z.string().min(3).max(500),
  })
  .superRefine((value, ctx) => {
    if (value.scope === LegalHoldScope.global) {
      if (value.subjectId != null && value.subjectId !== '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Global legal holds must not include a subject id',
          path: ['subjectId'],
        });
      }
      return;
    }
    if (!value.subjectId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'User and workplace legal holds require a subject id',
        path: ['subjectId'],
      });
    }
  });

async function requireLegalHoldManager(req: AuthRequest, res: import('express').Response) {
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
  });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return null;
  }
  const allowed = await canManageLegalHolds(profile.id, profile.worksiteId);
  if (!allowed) {
    res.status(403).json({
      error: 'Only Circle organisers at your worksite can manage legal holds',
    });
    return null;
  }
  return profile;
}

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`legal-holds-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many legal hold list reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'legal-holds-read' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
  });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const canManage = await canManageLegalHolds(profile.id, profile.worksiteId);
  if (!canManage) {
    res.status(403).json({
      error: 'Only Circle organisers at your worksite can list legal holds',
      canManage: false,
    });
    return;
  }
  const activeOnly = String(req.query.active ?? 'true') !== 'false';
  const holds = await prisma.legalHold.findMany({
    where: activeOnly ? { active: true } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({
    canManage: true,
    scopes: Object.values(LegalHoldScope),
    count: holds.length,
    holds,
  });
});

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`legal-hold:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many legal hold changes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'legal-hold' },
    );
    return;
  }
  const profile = await requireLegalHoldManager(req, res);
  if (!profile) return;

  const parsed = placeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid legal hold' });
    return;
  }

  const subjectId =
    parsed.data.scope === LegalHoldScope.global
      ? null
      : (parsed.data.subjectId ?? null);

  if (parsed.data.scope === LegalHoldScope.user && subjectId) {
    const user = await prisma.user.findUnique({ where: { id: subjectId } });
    if (!user) {
      res.status(404).json({ error: 'User not found for legal hold' });
      return;
    }
  }
  if (parsed.data.scope === LegalHoldScope.workplace && subjectId) {
    const workplace = await prisma.workplace.findUnique({
      where: { id: subjectId },
    });
    if (!workplace) {
      res.status(404).json({ error: 'Workplace not found for legal hold' });
      return;
    }
  }

  const hold = await prisma.legalHold.create({
    data: {
      scope: parsed.data.scope,
      subjectId,
      reason: parsed.data.reason,
      active: true,
    },
  });

  await recordEvent({
    type: 'legal_hold_placed',
    actorUserId: req.userId,
    subjectType: 'legal_hold',
    subjectId: hold.id,
    payload: {
      scope: hold.scope,
      holdSubjectId: hold.subjectId,
      reason: hold.reason,
    },
  });

  res.status(201).json({ hold });
});

router.post('/:id/release', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`legal-hold:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many legal hold changes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'legal-hold' },
    );
    return;
  }
  const profile = await requireLegalHoldManager(req, res);
  if (!profile) return;

  const holdId = String(req.params.id);
  const existing = await prisma.legalHold.findUnique({ where: { id: holdId } });
  if (!existing) {
    res.status(404).json({ error: 'Legal hold not found' });
    return;
  }
  if (!existing.active) {
    res.status(409).json({ error: 'Legal hold is already released' });
    return;
  }

  const hold = await prisma.legalHold.update({
    where: { id: existing.id },
    data: {
      active: false,
      releasedAt: new Date(),
    },
  });

  await recordEvent({
    type: 'legal_hold_released',
    actorUserId: req.userId,
    subjectType: 'legal_hold',
    subjectId: hold.id,
    payload: {
      scope: hold.scope,
      holdSubjectId: hold.subjectId,
      reason: hold.reason,
    },
  });

  res.json({ hold });
});

export default router;
