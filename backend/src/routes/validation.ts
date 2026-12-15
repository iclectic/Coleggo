import {
  Prisma,
  TelemetryPlatform,
  ValidationSeverity,
  ValidationTaskOutcome,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { prisma } from '../lib/prisma';
import { toTelemetryPlatform } from '../lib/telemetryPlatform';
import {
  renderValidationMarkdown,
  summariseValidationSessions,
  VALIDATION_TASK_KEYS,
  VALIDATION_TASK_OUTCOMES,
} from '../lib/validationSummary';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

const sessionBodySchema = z.object({
  participantAlias: z.string().min(2).max(64),
  device: z.string().max(64).optional(),
  taskOutcomes: z.record(z.nativeEnum(ValidationTaskOutcome)),
  observations: z.string().max(4000).optional(),
  severity: z.nativeEnum(ValidationSeverity).optional(),
  recommendedAction: z.string().max(1000).optional(),
});

function taskOutcomeCount(taskOutcomes: unknown): number {
  if (!taskOutcomes || typeof taskOutcomes !== 'object') return 0;
  return Object.keys(taskOutcomes as Record<string, unknown>).length;
}

router.get('/checklist', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`validation-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many validation pack reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'validation-read' },
    );
    return;
  }
  res.json({
    source: 'docs/prototype_validation_plan.md',
    tasks: [
      { key: 'privacy', label: 'Understand privacy' },
      { key: 'setup', label: 'Set up a commute' },
      { key: 'match', label: 'Evaluate a match' },
      { key: 'join', label: 'Request to join' },
      { key: 'journey', label: 'Manage a journey' },
      { key: 'dataControl', label: 'Control data' },
      { key: 'safetyLimits', label: 'Interpret safety limits' },
      { key: 'accountEntry', label: 'Account entry (backend sessions)' },
      { key: 'linkedAccounts', label: 'Linked accounts (backend sessions)' },
    ],
    severities: Object.values(ValidationSeverity),
    outcomes: VALIDATION_TASK_OUTCOMES,
    devices: Object.values(TelemetryPlatform),
    taskKeys: VALIDATION_TASK_KEYS,
  });
});

router.post('/sessions', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`validation-session:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many validation session writes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'validation-session' },
    );
    return;
  }
  const parsed = sessionBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid validation session' });
    return;
  }
  const session = await prisma.validationSession.create({
    data: {
      facilitatorUserId: req.userId,
      participantAlias: parsed.data.participantAlias,
      device: toTelemetryPlatform(parsed.data.device),
      taskOutcomes: parsed.data.taskOutcomes as Prisma.InputJsonValue,
      observations: parsed.data.observations,
      severity: parsed.data.severity,
      recommendedAction: parsed.data.recommendedAction,
    },
  });
  await recordEvent({
    type: 'validation_session_recorded',
    actorUserId: req.userId,
    subjectType: 'validation_session',
    subjectId: session.id,
    payload: {
      participantAlias: session.participantAlias,
      device: session.device,
      severity: session.severity,
      taskOutcomeCount: taskOutcomeCount(session.taskOutcomes),
      // Do not store free-text observations or recommended actions in the audit trail.
      hasObservations: Boolean(session.observations),
      hasRecommendedAction: Boolean(session.recommendedAction),
    },
  });
  res.status(201).json({ session });
});

router.patch('/sessions/:id', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`validation-session-update:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many validation session updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'validation-session-update' },
    );
    return;
  }
  const parsed = sessionBodySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid validation session update' });
    return;
  }
  const sessionId = String(req.params.id);
  const existing = await prisma.validationSession.findUnique({
    where: { id: sessionId },
  });
  if (!existing) {
    res.status(404).json({ error: 'Validation session not found' });
    return;
  }
  if (existing.facilitatorUserId && existing.facilitatorUserId !== req.userId) {
    res.status(403).json({ error: 'Only the recording facilitator can edit this session' });
    return;
  }
  const session = await prisma.validationSession.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.participantAlias
        ? { participantAlias: parsed.data.participantAlias }
        : {}),
      ...(parsed.data.device !== undefined
        ? { device: toTelemetryPlatform(parsed.data.device) ?? null }
        : {}),
      ...(parsed.data.taskOutcomes
        ? { taskOutcomes: parsed.data.taskOutcomes as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.observations !== undefined
        ? { observations: parsed.data.observations }
        : {}),
      ...(parsed.data.severity !== undefined
        ? { severity: parsed.data.severity }
        : {}),
      ...(parsed.data.recommendedAction !== undefined
        ? { recommendedAction: parsed.data.recommendedAction }
        : {}),
      facilitatorUserId: existing.facilitatorUserId ?? req.userId,
    },
  });
  await recordEvent({
    type: 'validation_session_updated',
    actorUserId: req.userId,
    subjectType: 'validation_session',
    subjectId: session.id,
    payload: {
      participantAlias: session.participantAlias,
      device: session.device,
      severity: session.severity,
      taskOutcomeCount: taskOutcomeCount(session.taskOutcomes),
      // Do not store free-text observations or recommended actions in the audit trail.
      hasObservations: Boolean(session.observations),
      hasRecommendedAction: Boolean(session.recommendedAction),
      fields: Object.keys(parsed.data),
    },
  });
  res.json({ session });
});

router.get('/sessions', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`validation-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many validation pack reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'validation-read' },
    );
    return;
  }
  const sessions = await prisma.validationSession.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ sessions });
});

router.get('/summary', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`validation-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many validation pack reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'validation-read' },
    );
    return;
  }
  const sessions = await prisma.validationSession.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  res.json({ summary: summariseValidationSessions(sessions) });
});

router.get('/export', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`validation-export:${req.userId ?? 'unknown'}`, 5, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many validation exports. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'validation-export' },
    );
    return;
  }
  const format = String(req.query.format ?? 'markdown');
  const sessions = await prisma.validationSession.findMany({
    orderBy: { createdAt: 'asc' },
    take: 200,
  });
  if (format === 'json') {
    res.json({
      exportedAt: new Date().toISOString(),
      summary: summariseValidationSessions(sessions),
      sessions,
    });
    return;
  }
  const markdown = renderValidationMarkdown(sessions);
  res.type('text/markdown').send(markdown);
});

export default router;
