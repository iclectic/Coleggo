import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import {
  PILOT_AREA_CATALOG,
  mergeAreaCatalog,
} from '../lib/areaCatalog';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import {
  COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOUR_PRESETS,
  COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS,
  normalizeCompletedJourneyArchiveWindowHours,
  normalizeCompletedNextJourneyWindowHours,
} from '../lib/nextJourney';
import {
  WORKPLACE_VERIFICATION_REQUIRED_FOR_INVITE_MESSAGE,
  canRotateWorkplaceInvitation,
  isVerificationCurrent,
  verificationExpiresAt,
} from '../lib/workplaceAccess';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

const completedWindowBodySchema = z.object({
  hours: z.number().int().refine(
    (value) => (COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS as readonly number[]).includes(value),
    { message: 'Completed window hours must be one of 2, 4, 6, 8 or 12.' },
  ),
});

const archiveWindowBodySchema = z.object({
  hours: z.number().int().refine(
    (value) => (COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOUR_PRESETS as readonly number[]).includes(value),
    { message: 'Archive window hours must be one of 2, 4, 6, 8 or 12.' },
  ),
});

/** Public pilot home-area catalog (broad labels only; no exact addresses). */
router.get('/areas', async (req, res) => {
  const rate = checkRateLimit(`workplaces-public:${req.ip ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace catalogue reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'workplaces-public' },
    );
    return;
  }
  res.json({
    note:
      'Approximate home areas and corridors for commuting matches. Exact home addresses are not collected here.',
    areas: PILOT_AREA_CATALOG,
  });
});

/** Worksite-aware catalog: pilot areas plus colleague home areas at the caller's worksite. */
router.get('/me/areas', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`workplaces-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'workplaces-read' },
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
  const colleagues = await prisma.profile.findMany({
    where: { worksiteId: profile.worksiteId },
    select: { homeArea: true, corridor: true },
    distinct: ['homeArea'],
  });
  res.json({
    note:
      'Approximate home areas and corridors for your worksite. Exact home addresses are not collected here.',
    areas: mergeAreaCatalog(PILOT_AREA_CATALOG, colleagues),
  });
});

router.get('/', async (req, res) => {
  const rate = checkRateLimit(`workplaces-public:${req.ip ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace catalogue reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'workplaces-public' },
    );
    return;
  }
  const workplaces = await prisma.workplace.findMany({
    include: { worksites: true },
    orderBy: { name: 'asc' },
  });
  res.json({
    workplaces: workplaces.map((workplace) => ({
      id: workplace.id,
      name: workplace.name,
      slug: workplace.slug,
      domain: workplace.domain,
      allowedDomains: [workplace.domain, ...workplace.allowedDomains],
      hasInvitationCode: Boolean(workplace.invitationCode),
      verificationValidDays: workplace.verificationValidDays,
      completedNextJourneyWindowHours: workplace.completedNextJourneyWindowHours,
      completedJourneyArchiveWindowHours: workplace.completedJourneyArchiveWindowHours,
      worksites: workplace.worksites.map((worksite) => ({
        id: worksite.id,
        name: worksite.name,
        approxLatitude: worksite.approxLatitude,
        approxLongitude: worksite.approxLongitude,
      })),
    })),
  });
});

router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`workplaces-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'workplaces-read' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: { include: { worksites: true } } } } },
  });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const workplace = profile.worksite.workplace;
  const verificationCurrent = isVerificationCurrent(profile, workplace);
  res.json({
    workplace: {
      id: workplace.id,
      name: workplace.name,
      slug: workplace.slug,
      domain: workplace.domain,
      allowedDomains: [workplace.domain, ...workplace.allowedDomains],
      verificationValidDays: workplace.verificationValidDays,
      completedNextJourneyWindowHours: workplace.completedNextJourneyWindowHours,
      completedNextJourneyWindowHourPresets: [
        ...COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS,
      ],
      completedJourneyArchiveWindowHours: workplace.completedJourneyArchiveWindowHours,
      completedJourneyArchiveWindowHourPresets: [
        ...COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOUR_PRESETS,
      ],
      worksites: workplace.worksites.map((worksite) => ({
        id: worksite.id,
        name: worksite.name,
        approxLatitude: worksite.approxLatitude,
        approxLongitude: worksite.approxLongitude,
      })),
    },
    worksiteId: profile.worksiteId,
    workplaceVerified: profile.workplaceVerified,
    verificationCurrent,
    verifiedAt: profile.verifiedAt,
    verificationExpiresAt: profile.verifiedAt
      ? verificationExpiresAt(profile.verifiedAt, workplace.verificationValidDays)
      : null,
  });
});

/** Resolve an employer invitation without creating an account yet. */
router.post('/invite/resolve', async (req, res) => {
  const rate = checkRateLimit(`invite-resolve:${req.ip ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many invitation lookups. Please wait a minute.',
      { actorUserId: req.userId ?? null, keyPrefix: 'invite-resolve' },
    );
    return;
  }
  const schema = z.object({ invitationCode: z.string().min(4) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const attempted =
      typeof req.body?.invitationCode === 'string' ? req.body.invitationCode : '';
    await recordEvent({
      type: 'workplace_invitation_resolve_failed',
      actorUserId: null,
      subjectType: 'worksite',
      subjectId: 'invite-resolve-miss',
      payload: {
        source: 'workplace_resolve',
        reason: 'invalid_format',
        // Length only — never store the attempted code.
        codeLength: attempted.length,
      },
    });
    res.status(400).json({ error: 'Invalid invitation code' });
    return;
  }
  const workplace = await prisma.workplace.findUnique({
    where: { invitationCode: parsed.data.invitationCode },
    include: { worksites: true },
  });
  if (!workplace) {
    await recordEvent({
      type: 'workplace_invitation_resolve_failed',
      actorUserId: null,
      subjectType: 'worksite',
      subjectId: 'invite-resolve-miss',
      payload: {
        source: 'workplace_resolve',
        reason: 'not_found',
        // Length only — never store the attempted code.
        codeLength: parsed.data.invitationCode.length,
      },
    });
    res.status(404).json({ error: 'Invitation code not found' });
    return;
  }
  await recordEvent({
    type: 'workplace_invitation_resolved',
    actorUserId: null,
    subjectType: 'worksite',
    subjectId: workplace.worksites[0]?.id ?? workplace.id,
    payload: {
      workplaceId: workplace.id,
      source: 'workplace_resolve',
      // Do not store the live invitation code in the audit trail.
      worksiteCount: workplace.worksites.length,
    },
  });
  res.json({
    workplace: {
      id: workplace.id,
      name: workplace.name,
      slug: workplace.slug,
      domain: workplace.domain,
      allowedDomains: [workplace.domain, ...workplace.allowedDomains],
      worksites: workplace.worksites.map((worksite) => ({
        id: worksite.id,
        name: worksite.name,
        approxLatitude: worksite.approxLatitude,
        approxLongitude: worksite.approxLongitude,
      })),
    },
  });
});

/** Facilitator view of the current workplace invitation code. */
router.get('/me/invitation', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`workplaces-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many workplace reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'workplaces-read' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!profile?.worksite?.workplace) {
    res.status(404).json({ error: 'Workplace not found' });
    return;
  }
  const workplace = profile.worksite.workplace;
  const verified = isVerificationCurrent(profile, workplace);
  const canRotate =
    verified && (await canRotateWorkplaceInvitation(profile.id, profile.worksiteId));
  res.json({
    workplaceId: workplace.id,
    workplaceName: workplace.name,
    invitationCode: verified ? workplace.invitationCode : null,
    domain: workplace.domain,
    canRotate,
    workplaceVerified: verified,
    completedNextJourneyWindowHours: workplace.completedNextJourneyWindowHours,
    completedNextJourneyWindowHourPresets: [
      ...COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS,
    ],
    completedJourneyArchiveWindowHours: workplace.completedJourneyArchiveWindowHours,
    completedJourneyArchiveWindowHourPresets: [
      ...COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOUR_PRESETS,
    ],
    canUpdateCompletedWindow: canRotate,
    canUpdateArchiveWindow: canRotate,
  });
});

/**
 * Organiser update for how long completed journeys stay on the next board.
 */
router.patch('/me/completed-window', requireAuth, async (req: AuthRequest, res) => {
  const parsed = completedWindowBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid completed window hours.',
    });
    return;
  }
  const rate = checkRateLimit(
    `workplace-completed-window:${req.userId ?? 'unknown'}`,
    10,
    60_000,
  );
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many completed-window updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'workplace-completed-window' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!profile?.worksite?.workplace) {
    res.status(404).json({ error: 'Workplace not found' });
    return;
  }
  if (!isVerificationCurrent(profile, profile.worksite.workplace)) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_INVITE_MESSAGE });
    return;
  }
  const canUpdate = await canRotateWorkplaceInvitation(profile.id, profile.worksiteId);
  if (!canUpdate) {
    res.status(403).json({
      error: 'Only Circle organisers can update the completed journey window.',
    });
    return;
  }
  const hours = normalizeCompletedNextJourneyWindowHours(parsed.data.hours);
  const previousHours = profile.worksite.workplace.completedNextJourneyWindowHours;
  const workplace = await prisma.workplace.update({
    where: { id: profile.worksite.workplace.id },
    data: { completedNextJourneyWindowHours: hours },
  });
  await recordEvent({
    type: 'workplace_completed_window_updated',
    actorUserId: req.userId,
    subjectType: 'worksite',
    subjectId: profile.worksiteId,
    payload: {
      workplaceId: workplace.id,
      previousHours,
      hours,
    },
  });
  res.json({
    workplaceId: workplace.id,
    workplaceName: workplace.name,
    completedNextJourneyWindowHours: workplace.completedNextJourneyWindowHours,
    completedNextJourneyWindowHourPresets: [
      ...COMPLETED_NEXT_JOURNEY_WINDOW_HOUR_PRESETS,
    ],
    canUpdateCompletedWindow: true,
  });
});

/**
 * Organiser update for how long after complete before archive eligibility.
 */
router.patch('/me/archive-window', requireAuth, async (req: AuthRequest, res) => {
  const parsed = archiveWindowBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid archive window hours.',
    });
    return;
  }
  const rate = checkRateLimit(
    `workplace-archive-window:${req.userId ?? 'unknown'}`,
    10,
    60_000,
  );
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many archive-window updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'workplace-archive-window' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!profile?.worksite?.workplace) {
    res.status(404).json({ error: 'Workplace not found' });
    return;
  }
  if (!isVerificationCurrent(profile, profile.worksite.workplace)) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_INVITE_MESSAGE });
    return;
  }
  const canUpdate = await canRotateWorkplaceInvitation(profile.id, profile.worksiteId);
  if (!canUpdate) {
    res.status(403).json({
      error: 'Only Circle organisers can update the completed journey archive window.',
    });
    return;
  }
  const hours = normalizeCompletedJourneyArchiveWindowHours(parsed.data.hours);
  const previousHours = profile.worksite.workplace.completedJourneyArchiveWindowHours;
  const workplace = await prisma.workplace.update({
    where: { id: profile.worksite.workplace.id },
    data: { completedJourneyArchiveWindowHours: hours },
  });
  await recordEvent({
    type: 'workplace_archive_window_updated',
    actorUserId: req.userId,
    subjectType: 'worksite',
    subjectId: profile.worksiteId,
    payload: {
      workplaceId: workplace.id,
      previousHours,
      hours,
    },
  });
  res.json({
    workplaceId: workplace.id,
    workplaceName: workplace.name,
    completedJourneyArchiveWindowHours: workplace.completedJourneyArchiveWindowHours,
    completedJourneyArchiveWindowHourPresets: [
      ...COMPLETED_JOURNEY_ARCHIVE_WINDOW_HOUR_PRESETS,
    ],
    canUpdateArchiveWindow: true,
  });
});

router.post('/me/invitation/rotate', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`invite-rotate:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many invitation rotations. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'invite-rotate' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!profile?.worksite?.workplace) {
    res.status(404).json({ error: 'Workplace not found' });
    return;
  }
  if (!isVerificationCurrent(profile, profile.worksite.workplace)) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_INVITE_MESSAGE });
    return;
  }
  const canRotate = await canRotateWorkplaceInvitation(profile.id, profile.worksiteId);
  if (!canRotate) {
    res.status(403).json({
      error: 'Only Circle organisers can rotate the workplace invitation code',
    });
    return;
  }
  const slug = profile.worksite.workplace.slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const invitationCode = `${slug || 'WORK'}-${suffix}`;
  const workplace = await prisma.workplace.update({
    where: { id: profile.worksite.workplace.id },
    data: { invitationCode },
  });
  await recordEvent({
    type: 'workplace_invitation_rotated',
    actorUserId: req.userId,
    subjectType: 'worksite',
    subjectId: profile.worksiteId,
    payload: {
      workplaceId: workplace.id,
      // Do not store the live invitation code in the audit trail.
      rotated: true,
    },
  });
  res.json({
    workplaceId: workplace.id,
    workplaceName: workplace.name,
    invitationCode: workplace.invitationCode,
    domain: workplace.domain,
    canRotate: true,
  });
});

export default router;
