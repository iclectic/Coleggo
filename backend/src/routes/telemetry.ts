import { Prisma, TelemetryKind } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { evaluateAttestationHeader } from '../lib/deviceAttestation';
import { listMockSpans, recordMockSpan } from '../lib/mockOtel';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { toTelemetryPlatform } from '../lib/telemetryPlatform';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

const eventSchema = z.object({
  kind: z.nativeEnum(TelemetryKind),
  message: z.string().min(3).max(2000),
  stack: z.string().max(12000).optional(),
  platform: z.string().max(64).optional(),
  appVersion: z.string().max(64).optional(),
  metadata: z.record(z.unknown()).optional(),
});

router.post('/events', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`telemetry:${req.userId}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many telemetry events. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'telemetry' },
    );
    return;
  }

  const attestation = evaluateAttestationHeader(req.headers['x-coleggo-attestation']);
  if (attestation === 'rejected') {
    res.status(403).json({ error: 'Device attestation failed.' });
    return;
  }

  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const started = Date.now();
  const platform = toTelemetryPlatform(parsed.data.platform);
  const event = await prisma.clientTelemetryEvent.create({
    data: {
      userId: req.userId,
      kind: parsed.data.kind,
      message: parsed.data.message,
      stack: parsed.data.stack,
      platform,
      appVersion: parsed.data.appVersion,
      attestationState: attestation,
      metadata: parsed.data.metadata
        ? (parsed.data.metadata as Prisma.InputJsonValue)
        : undefined,
    },
  });

  recordMockSpan({
    name: `telemetry.${parsed.data.kind}`,
    durationMs: Date.now() - started,
    attributes: {
      'http.route': '/telemetry/events',
      'coleggo.attestation': attestation,
      'coleggo.kind': parsed.data.kind,
    },
    status: parsed.data.kind === 'crash' ? 'error' : 'ok',
  });

  res.status(201).json({
    event: {
      id: event.id,
      kind: event.kind,
      attestationState: event.attestationState,
      createdAt: event.createdAt,
    },
  });
});

router.get('/events', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`telemetry-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many telemetry reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'telemetry-read' },
    );
    return;
  }
  const events = await prisma.clientTelemetryEvent.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      kind: true,
      message: true,
      platform: true,
      appVersion: true,
      attestationState: true,
      createdAt: true,
    },
  });
  res.json({ events });
});

/** Mock OTEL JSON dump for staging on-call. */
router.get('/traces', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`telemetry-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many telemetry reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'telemetry-read' },
    );
    return;
  }
  const limit = Number(req.query.limit ?? 50);
  const spans = listMockSpans(Number.isFinite(limit) ? limit : 50);
  res.json({
    exporter: 'mock-otel-json',
    note: 'In-process span buffer only. Real OpenTelemetry collectors remain deferred.',
    spans,
  });
});

/** Pilot mock attestation policy for facilitator diagnostics. */
router.get('/attestation', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`telemetry-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many telemetry reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'telemetry-read' },
    );
    return;
  }
  res.json({
    provider: 'mock',
    header: 'X-Coleggo-Attestation',
    note:
      'Pilot builds use mock tokens only. Real Play Integrity / App Attest remain deferred.',
    tokens: [
      {
        value: 'mock-ok',
        state: 'verified',
        description: 'Accepted mock attestation for staging diagnostics.',
      },
      {
        value: 'mock-fail',
        state: 'rejected',
        description: 'Rejected mock attestation; telemetry posts return 403.',
      },
      {
        value: null,
        state: 'unverified',
        description: 'Missing or unknown header; events are stored as unverified.',
      },
    ],
  });
});

export default router;
