import {
  CorridorBand,
  MembershipRole,
  NotificationPriority,
  NotificationType,
  RequestStatus,
  RequestType,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import {
  assertCircleTransition,
  canTransitionCircle,
} from '../lib/circleStates';
import { suggestCostShare } from '../lib/costShareSuggestion';
import { withIdempotency } from '../lib/idempotency';
import { parseDepartureWindow } from '../lib/jobs/generateJourneys';
import { notifyUser } from '../lib/notifyUser';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import {
  assertCanLeaveCircle,
  assertCanNominateAsBackup,
  assertCanReceiveOrganiserTransfer,
} from '../lib/membershipGuards';
import { resolveCircleMeetingPlace } from '../lib/meetingPlaces';
import { pickupSeatCheck, resolvePickupStops } from '../lib/pickupStops';
import { requestExpiresAt } from '../lib/requestExpiry';
import { assertRequestTransition } from '../lib/requestStates';
import {
  WORKPLACE_VERIFICATION_REQUIRED_FOR_ACCEPT_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_JOIN_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_JOINEE_MESSAGE,
  isVerificationCurrent,
} from '../lib/workplaceAccess';
import { paramId, requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`circles-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle read requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'circles-read' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: true },
  });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const circles = await prisma.commuteCircle.findMany({
    where: {
      worksiteId: profile.worksiteId,
      state: { in: ['active', 'full', 'forming', 'paused'] },
    },
    include: {
      memberships: { include: { profile: true } },
      pickupStops: { orderBy: { sequence: 'asc' } },
      _count: { select: { memberships: true, requests: true } },
    },
  });
  res.json({
    circles: circles.map((circle) => ({
      id: circle.id,
      name: circle.name,
      shiftLabel: circle.shiftLabel,
      days: circle.days,
      departureWindow: circle.departureWindow,
      returnDepartureWindow: circle.returnDepartureWindow,
      seats: circle.seats,
      state: circle.state,
      backupDriverId: circle.backupDriverId,
      meetingPointLabel: circle.meetingPointLabel,
      meetingPlaceId: circle.meetingPlaceId,
      meetingPlaceApproxLatitude: circle.meetingPlaceApproxLatitude,
      meetingPlaceApproxLongitude: circle.meetingPlaceApproxLongitude,
      pickupRecognitionNote: circle.pickupRecognitionNote,
      costShareAgreement: circle.costShareAgreement,
      costShareAmountPence: circle.costShareAmountPence,
      corridorBand: circle.corridorBand,
      memberCount: circle._count.memberships,
      pendingRequestCount: circle._count.requests,
      members: circle.memberships.map((member) => ({
        id: member.profile.id,
        firstName: member.profile.firstName,
        initials: member.profile.initials,
        role: member.role,
        paused: member.paused,
        pickupStopId: member.pickupStopId,
      })),
      pickupStops: circle.pickupStops.map((stop) => ({
        id: stop.id,
        sequence: stop.sequence,
        label: stop.label,
        meetingPlaceId: stop.meetingPlaceId,
      })),
    })),
  });
});

async function notifyCircleMembersExcept(
  circleId: string,
  exceptUserIds: Array<string | undefined>,
  input: { title: string; body: string; priority?: NotificationPriority },
) {
  const skip = new Set(exceptUserIds.filter((id): id is string => Boolean(id)));
  const members = await prisma.circleMembership.findMany({
    where: { circleId },
    include: { profile: { select: { userId: true } } },
  });
  for (const member of members) {
    if (skip.has(member.profile.userId)) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: input.title,
      body: input.body,
      priority: input.priority ?? NotificationPriority.actionRequired,
    });
  }
}

async function requireOrganiser(userId: string | undefined, circleId: string) {
  const profile = await prisma.profile.findUnique({ where: { userId } });
  if (!profile) {
    return { ok: false as const, error: 'Profile not found', status: 404 as const };
  }
  const membership = await prisma.circleMembership.findUnique({
    where: { circleId_profileId: { circleId, profileId: profile.id } },
  });
  const isOrganiser = membership
    && (membership.role === MembershipRole.organiser || membership.role === MembershipRole.driver);
  if (!isOrganiser) {
    return {
      ok: false as const,
      error: 'Only organisers can manage this circle',
      status: 403 as const,
    };
  }
  return { ok: true as const, profile, membership };
}

router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`circles-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle read requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'circles-read' },
    );
    return;
  }
  const circle = await prisma.commuteCircle.findUnique({
    where: { id },
    include: {
      worksite: { include: { workplace: true } },
      memberships: { include: { profile: true } },
      pickupStops: { orderBy: { sequence: 'asc' } },
      requests: { include: { requester: { include: { profile: true } } } },
      journeys: {
        where: { state: { in: ['scheduled', 'awaitingConfirmation', 'confirmed'] } },
        orderBy: { scheduledFor: 'asc' },
        take: 1,
      },
    },
  });
  if (!circle) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  const isMember = circle.memberships.some((m) => m.profileId === profile?.id);
  const existingRequest = circle.requests.find(
    (r) => r.requesterId === req.userId && r.status === RequestStatus.pending,
  );
  res.json({
    id: circle.id,
    name: circle.name,
    shiftLabel: circle.shiftLabel,
    days: circle.days,
    departureWindow: circle.departureWindow,
    returnDepartureWindow: circle.returnDepartureWindow,
    seats: circle.seats,
    state: circle.state,
    isMember,
    hasPendingRequest: !!existingRequest,
    backupDriverId: circle.backupDriverId,
    members: circle.memberships.map((m) => ({
      id: m.profile.id,
      firstName: m.profile.firstName,
      initials: m.profile.initials,
      role: m.role,
      paused: m.paused,
      pickupStopId: m.pickupStopId,
    })),
    pickupStops: circle.pickupStops.map((stop) => ({
      id: stop.id,
      sequence: stop.sequence,
      label: stop.label,
      meetingPlaceId: stop.meetingPlaceId,
    })),
    seatCheck: pickupSeatCheck({
      seats: circle.seats,
      activeMemberCount: circle.memberships.filter((member) => !member.paused).length,
    }),
    requests: isMember
      ? circle.requests
          .filter((r) => r.status === RequestStatus.pending)
          .map((r) => ({
            id: r.id,
            requesterId: r.requesterId,
            requesterProfileId: r.requester.profile?.id ?? null,
            firstName: r.requester.profile?.firstName,
            initials: r.requester.profile?.initials,
            message: r.message,
            status: r.status,
            type: r.type,
            circleId: r.circleId,
            createdAt: r.createdAt,
            expiresAt: requestExpiresAt(r.createdAt),
          }))
      : [],
    meetingPointLabel: circle.meetingPointLabel,
    meetingPlaceId: circle.meetingPlaceId,
    meetingPlaceApproxLatitude: circle.meetingPlaceApproxLatitude,
    meetingPlaceApproxLongitude: circle.meetingPlaceApproxLongitude,
    pickupRecognitionNote: circle.pickupRecognitionNote,
    costShareAgreement: circle.costShareAgreement,
    costShareAmountPence: circle.costShareAmountPence,
    corridorBand: circle.corridorBand,
    nextJourney: circle.journeys[0]
      ? { id: circle.journeys[0].id, scheduledFor: circle.journeys[0].scheduledFor, state: circle.journeys[0].state }
      : null,
  });
});

router.post('/:id/pause', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`circle-pause:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle pause or resume attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'circle-pause' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const access = await requireOrganiser(req.userId, id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }
  const existing = await prisma.commuteCircle.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  try {
    assertCircleTransition(existing.state, 'paused');
  } catch {
    res.status(409).json({
      error: `Cannot pause a circle that is ${existing.state}.`,
    });
    return;
  }
  const circle = await prisma.commuteCircle.update({
    where: { id },
    data: { state: 'paused' },
  });
  await recordEvent({
    type: 'circle_paused',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: { previousState: existing.state },
  });
  await notifyCircleMembersExcept(id, [req.userId], {
    title: 'Circle paused',
    body: `${circle.name} has been paused by the organiser. Journeys will not run until it resumes.`,
  });
  res.json({ circle });
});

router.post('/:id/resume', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`circle-pause:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle pause or resume attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'circle-pause' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const access = await requireOrganiser(req.userId, id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }
  const memberCount = await prisma.circleMembership.count({ where: { circleId: id } });
  const circle = await prisma.commuteCircle.findUnique({ where: { id } });
  if (!circle) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  const nextState = memberCount >= circle.seats ? 'full' : 'active';
  try {
    assertCircleTransition(circle.state, nextState);
  } catch {
    res.status(409).json({
      error: `Cannot resume a circle that is ${circle.state}.`,
    });
    return;
  }
  const updated = await prisma.commuteCircle.update({
    where: { id },
    data: { state: nextState },
  });
  await recordEvent({
    type: 'circle_resumed',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: { state: nextState },
  });
  await notifyCircleMembersExcept(id, [req.userId], {
    title: 'Circle resumed',
    body: `${updated.name} is active again. Check upcoming journeys and confirm as usual.`,
  });
  res.json({ circle: updated });
});

router.patch('/:id', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const settingsRate = checkRateLimit(
    `circle-settings:${req.userId ?? 'unknown'}`,
    20,
    60_000,
  );
  if (!settingsRate.allowed) {
    await respondRateLimited(
      res,
      settingsRate,
      'Too many circle settings updates. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'circle-settings' },
    );
    return;
  }
  const schema = z.object({
    seats: z.number().int().min(1).max(8).optional(),
    days: z.array(z.number().int().min(1).max(7)).min(1).max(7).optional(),
    departureWindow: z.string().min(3).optional(),
    returnDepartureWindow: z.string().min(3).max(20).nullable().optional(),
    meetingPointLabel: z.string().min(3).max(120).nullable().optional(),
    meetingPlaceId: z.string().min(3).max(64).nullable().optional(),
    pickupRecognitionNote: z.string().min(3).max(120).nullable().optional(),
    costShareAgreement: z.string().min(3).max(500).nullable().optional(),
    costShareAmountPence: z.number().int().min(0).max(5000).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update' });
    return;
  }
  const access = await requireOrganiser(req.userId, id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }
  if (parsed.data.seats != null) {
    const members = await prisma.circleMembership.count({ where: { circleId: id } });
    if (parsed.data.seats < members) {
      res.status(400).json({
        error: `Seats cannot be below the current ${members} members.`,
      });
      return;
    }
  }
  if (parsed.data.departureWindow != null) {
    if (!parseDepartureWindow(parsed.data.departureWindow)) {
      res.status(400).json({
        error:
          'Departure window must be HH:MM-HH:MM with a non-zero length. End earlier than start means overnight.',
      });
      return;
    }
  }
  if (parsed.data.returnDepartureWindow != null) {
    if (!parseDepartureWindow(parsed.data.returnDepartureWindow)) {
      res.status(400).json({
        error:
          'Ride-home window must be HH:MM-HH:MM with a non-zero length. End earlier than start means overnight.',
      });
      return;
    }
  }
  const meetingPointTouched =
    parsed.data.meetingPointLabel !== undefined
    || parsed.data.meetingPlaceId !== undefined;
  let meetingPlaceData:
    | {
        meetingPointLabel: string | null;
        meetingPlaceId: string | null;
        meetingPlaceApproxLatitude: number | null;
        meetingPlaceApproxLongitude: number | null;
      }
    | undefined;
  if (meetingPointTouched) {
    const resolved = resolveCircleMeetingPlace({
      meetingPlaceId: parsed.data.meetingPlaceId,
      meetingPointLabel: parsed.data.meetingPointLabel,
    });
    if ('error' in resolved) {
      res.status(400).json({ error: resolved.error });
      return;
    }
    meetingPlaceData = resolved;
  }
  const uniqueDays = parsed.data.days
    ? [...new Set(parsed.data.days)].sort((a, b) => a - b)
    : undefined;
  const clearsCostShare =
    parsed.data.costShareAgreement === null
    && (parsed.data.costShareAmountPence === null || parsed.data.costShareAmountPence === undefined);
  if (parsed.data.pickupRecognitionNote !== undefined && parsed.data.pickupRecognitionNote != null) {
    const note = parsed.data.pickupRecognitionNote.trim();
    if (note.length < 3 || note.length > 120) {
      res.status(400).json({
        error: 'Pickup tip must be between 3 and 120 characters.',
      });
      return;
    }
    const lower = note.toLowerCase();
    const looksPrivate =
      /\b(flat|apartment|apt\.?|house|driveway|door|postcode)\b/.test(lower)
      || /^\d+\s/.test(note);
    if (looksPrivate) {
      res.status(400).json({
        error: 'Use a public recognition tip, not a private address detail.',
      });
      return;
    }
  }
  const circle = await prisma.commuteCircle.update({
    where: { id },
    data: {
      seats: parsed.data.seats,
      days: uniqueDays,
      departureWindow: parsed.data.departureWindow,
      returnDepartureWindow: parsed.data.returnDepartureWindow,
      ...(meetingPlaceData ?? {}),
      pickupRecognitionNote: parsed.data.pickupRecognitionNote === undefined
        ? undefined
        : parsed.data.pickupRecognitionNote?.trim() || null,
      costShareAgreement: parsed.data.costShareAgreement,
      costShareAmountPence: parsed.data.costShareAmountPence,
      ...(clearsCostShare ? { corridorBand: null } : {}),
    },
  });
  if (parsed.data.seats != null) {
    await recordEvent({
      type: 'circle_seats_updated',
      actorUserId: req.userId,
      subjectType: 'circle',
      subjectId: id,
      payload: { seats: parsed.data.seats },
    });
  }
  if (parsed.data.departureWindow != null) {
    await recordEvent({
      type: 'circle_departure_window_updated',
      actorUserId: req.userId,
      subjectType: 'circle',
      subjectId: id,
      payload: { departureWindow: parsed.data.departureWindow },
    });
  }
  if (parsed.data.returnDepartureWindow !== undefined) {
    await recordEvent({
      type: 'circle_return_window_updated',
      actorUserId: req.userId,
      subjectType: 'circle',
      subjectId: id,
      payload: { returnDepartureWindow: parsed.data.returnDepartureWindow },
    });
  }
  if (uniqueDays != null) {
    await recordEvent({
      type: 'circle_days_updated',
      actorUserId: req.userId,
      subjectType: 'circle',
      subjectId: id,
      payload: { days: uniqueDays },
    });
  }
  if (meetingPlaceData) {
    await recordEvent({
      type: 'circle_meeting_point_updated',
      actorUserId: req.userId,
      subjectType: 'circle',
      subjectId: id,
      payload: {
        meetingPointLabel: meetingPlaceData.meetingPointLabel,
        meetingPlaceId: meetingPlaceData.meetingPlaceId,
      },
    });
  }
  if (parsed.data.pickupRecognitionNote !== undefined) {
    await recordEvent({
      type: 'circle_pickup_note_updated',
      actorUserId: req.userId,
      subjectType: 'circle',
      subjectId: id,
      payload: {
        pickupRecognitionNote: circle.pickupRecognitionNote,
      },
    });
    await notifyCircleMembersExcept(id, [req.userId], {
      title: 'Pickup tip updated',
      body: circle.pickupRecognitionNote
        ? `Pickup recognition tip: ${circle.pickupRecognitionNote}`
        : 'The pickup recognition tip was cleared.',
      priority: NotificationPriority.normal,
    });
  }
  const costShareTouched =
    parsed.data.costShareAgreement !== undefined
    || parsed.data.costShareAmountPence !== undefined;
  if (costShareTouched) {
    if (clearsCostShare || circle.costShareAgreement == null) {
      await recordEvent({
        type: 'circle_cost_share_cleared',
        actorUserId: req.userId,
        subjectType: 'circle',
        subjectId: id,
        payload: {},
      });
    } else {
      await recordEvent({
        type: 'circle_cost_share_updated',
        actorUserId: req.userId,
        subjectType: 'circle',
        subjectId: id,
        payload: {
          amountPence: circle.costShareAmountPence,
          corridorBand: circle.corridorBand,
          via: 'patch',
        },
      });
    }
  }
  const settingChanges: string[] = [];
  if (parsed.data.seats != null) settingChanges.push('seats');
  if (uniqueDays != null) settingChanges.push('commuting days');
  if (parsed.data.departureWindow != null) settingChanges.push('departure window');
  if (parsed.data.returnDepartureWindow !== undefined) {
    settingChanges.push('ride home');
  }
  if (meetingPlaceData) settingChanges.push('meeting point');
  if (costShareTouched) {
    settingChanges.push('cost-share');
  }
  if (settingChanges.length > 0) {
    await notifyCircleMembersExcept(id, [req.userId], {
      title: 'Circle settings updated',
      body: `${circle.name} settings changed (${settingChanges.join(', ')}). Check the Circle details before your next journey.`,
    });
  }
  res.json({ circle });
});

router.get('/:id/cost-share-suggestion', requireAuth, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`circles-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle read requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'circles-read' },
    );
    return;
  }
  const circle = await prisma.commuteCircle.findUnique({
    where: { id },
    include: { _count: { select: { memberships: true } } },
  });
  if (!circle) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  const queryBand = String(req.query.band ?? '');
  const corridorBand =
    queryBand === CorridorBand.short ||
    queryBand === CorridorBand.medium ||
    queryBand === CorridorBand.long
      ? queryBand
      : circle.corridorBand ?? CorridorBand.medium;
  const suggestion = suggestCostShare({
    dayCount: circle.days.length,
    seatCount: circle.seats,
    memberCount: circle._count.memberships,
    corridorBand,
  });
  res.json({ suggestion });
});

router.post('/:id/cost-share/apply', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`cost-share-apply:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many cost-share updates. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'cost-share-apply' },
    );
    return;
  }
  const schema = z.object({
    corridorBand: z.nativeEnum(CorridorBand).optional(),
    amountPence: z.number().int().min(0).max(5000).optional(),
    clear: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cost-share apply payload' });
    return;
  }
  const access = await requireOrganiser(req.userId, id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }
  if (parsed.data.clear) {
    const cleared = await prisma.commuteCircle.update({
      where: { id },
      data: {
        costShareAgreement: null,
        costShareAmountPence: null,
        corridorBand: null,
      },
    });
    await recordEvent({
      actorUserId: req.userId,
      type: 'circle_cost_share_cleared',
      subjectType: 'circle',
      subjectId: id,
      payload: {},
    });
    await notifyCircleMembersExcept(id, [req.userId], {
      title: 'Cost-share cleared',
      body: `${cleared.name} no longer has an optional cost-share agreement.`,
    });
    res.json({ circle: cleared, suggestion: null });
    return;
  }
  const circle = await prisma.commuteCircle.findUnique({
    where: { id },
    include: { _count: { select: { memberships: true } } },
  });
  if (!circle) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  const suggestion = suggestCostShare({
    dayCount: circle.days.length,
    seatCount: circle.seats,
    memberCount: circle._count.memberships,
    corridorBand: parsed.data.corridorBand ?? circle.corridorBand ?? CorridorBand.medium,
  });
  const amountPence = parsed.data.amountPence ?? suggestion.amountPence;
  const updated = await prisma.commuteCircle.update({
    where: { id },
    data: {
      costShareAgreement: suggestion.agreement,
      costShareAmountPence: amountPence,
      corridorBand: suggestion.assumptions.corridorBand,
    },
  });
  await recordEvent({
    actorUserId: req.userId,
    type: 'circle_cost_share_updated',
    subjectType: 'circle',
    subjectId: id,
    payload: { amountPence, corridorBand: suggestion.assumptions.corridorBand },
  });
  await notifyCircleMembersExcept(id, [req.userId], {
    title: 'Cost-share updated',
    body: `${updated.name} now has an optional colleague cost-share. Review the Circle details.`,
  });
  res.json({ circle: updated, suggestion: { ...suggestion, amountPence } });
});

router.post('/:id/backup-driver', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`backup-driver:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many backup driver updates. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'backup-driver' },
    );
    return;
  }
  const schema = z.object({ profileId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid backup driver' });
    return;
  }
  const access = await requireOrganiser(req.userId, id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }
  const membership = await prisma.circleMembership.findUnique({
    where: {
      circleId_profileId: { circleId: id, profileId: parsed.data.profileId },
    },
  });
  if (!membership) {
    res.status(400).json({ error: 'Backup driver must already be a circle member' });
    return;
  }
  try {
    assertCanNominateAsBackup(membership.role);
  } catch (error) {
    res.status(409).json({
      error: error instanceof Error
        ? error.message
        : 'That member cannot be nominated as backup driver.',
    });
    return;
  }

  const previousBackup = await prisma.commuteCircle.findUnique({
    where: { id },
    select: { backupDriverId: true },
  });
  if (
    previousBackup?.backupDriverId
    && previousBackup.backupDriverId !== parsed.data.profileId
  ) {
    const previousMembership = await prisma.circleMembership.findUnique({
      where: {
        circleId_profileId: {
          circleId: id,
          profileId: previousBackup.backupDriverId,
        },
      },
    });
    if (previousMembership?.role === MembershipRole.backupDriver) {
      await prisma.circleMembership.update({
        where: { id: previousMembership.id },
        data: { role: MembershipRole.passenger },
      });
    }
  }

  await prisma.circleMembership.update({
    where: { id: membership.id },
    data: { role: MembershipRole.backupDriver },
  });
  const circle = await prisma.commuteCircle.update({
    where: { id },
    data: { backupDriverId: parsed.data.profileId },
  });
  await recordEvent({
    type: 'circle_backup_nominated',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: { backupDriverId: parsed.data.profileId },
  });
  const nominee = await prisma.profile.findUnique({
    where: { id: parsed.data.profileId },
    select: { userId: true, firstName: true },
  });
  if (nominee && nominee.userId !== req.userId) {
    await notifyUser({
      userId: nominee.userId,
      type: NotificationType.backupDriver,
      title: 'Backup driver nomination',
      body: `You have been nominated as backup driver for ${circle.name}.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({ circle });
});

router.post('/:id/transfer-organiser', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`transfer-organiser:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many organiser transfers. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'transfer-organiser' },
    );
    return;
  }
  const schema = z.object({ profileId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid organiser transfer' });
    return;
  }
  const access = await requireOrganiser(req.userId, id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }
  const target = await prisma.circleMembership.findUnique({
    where: {
      circleId_profileId: { circleId: id, profileId: parsed.data.profileId },
    },
  });
  if (!target) {
    res.status(400).json({ error: 'Transfer target must already be a circle member' });
    return;
  }
  try {
    assertCanReceiveOrganiserTransfer(access.profile.id, target);
  } catch (error) {
    res.status(409).json({
      error: error instanceof Error
        ? error.message
        : 'That member cannot receive organiser responsibility.',
    });
    return;
  }

  await prisma.circleMembership.update({
    where: { id: target.id },
    data: { role: MembershipRole.organiser },
  });
  await prisma.circleMembership.update({
    where: { id: access.membership.id },
    data: { role: MembershipRole.passenger },
  });

  const circle = await prisma.commuteCircle.findUnique({ where: { id } });
  if (circle?.backupDriverId === parsed.data.profileId) {
    await prisma.commuteCircle.update({
      where: { id },
      data: { backupDriverId: null },
    });
  }

  await recordEvent({
    type: 'membership_organiser_transferred',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: {
      fromProfileId: access.profile.id,
      toProfileId: parsed.data.profileId,
    },
  });

  const refreshed = await prisma.commuteCircle.findUnique({ where: { id } });
  const circleName = refreshed?.name ?? 'your Circle';
  const newOrganiser = await prisma.profile.findUnique({
    where: { id: parsed.data.profileId },
    select: { userId: true, firstName: true },
  });
  if (newOrganiser && newOrganiser.userId !== req.userId) {
    await notifyUser({
      userId: newOrganiser.userId,
      type: NotificationType.system,
      title: 'You are now the organiser',
      body: `Organiser responsibility for ${circleName} has been transferred to you.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  await notifyCircleMembersExcept(id, [req.userId, newOrganiser?.userId], {
    title: 'Organiser transferred',
    body: `${circleName} has a new organiser${newOrganiser?.firstName ? ` (${newOrganiser.firstName})` : ''}.`,
  });
  res.json({ circle: refreshed });
});

router.get('/:id/attendance-summary', requireAuth, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`circles-read:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle read requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'circles-read' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const membership = await prisma.circleMembership.findUnique({
    where: { circleId_profileId: { circleId: id, profileId: profile.id } },
  });
  if (!membership) {
    res.status(403).json({ error: 'Only circle members can view attendance summaries' });
    return;
  }
  const journeys = await prisma.journeyOccurrence.findMany({
    where: { circleId: id },
    include: { attendances: true },
    orderBy: { scheduledFor: 'desc' },
    take: 14,
  });
  res.json({
    circleId: id,
    note:
      'Recent journey confirmation snapshot for this Circle. Counts are behavioural attendance signals only.',
    summaries: journeys.map((journey) => ({
      journeyId: journey.id,
      scheduledFor: journey.scheduledFor,
      state: journey.state,
      confirmed: journey.attendances.filter((a) => a.status === 'travelling').length,
      notTravelling: journey.attendances.filter((a) => a.status === 'notTravelling').length,
      undecided: journey.attendances.filter((a) => a.status === 'unsure').length,
      totalMembers: journey.attendances.length,
    })),
  });
});

router.post('/:id/pause-participation', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`pause-participation:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many participation pause updates. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'pause-participation' },
    );
    return;
  }
  const schema = z.object({ paused: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const membership = await prisma.circleMembership.update({
    where: { circleId_profileId: { circleId: id, profileId: profile.id } },
    data: {
      paused: parsed.data.paused,
      pauseReason: parsed.data.paused ? 'user' : null,
    },
  });
  await recordEvent({
    type: 'membership_paused',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: {
      paused: parsed.data.paused,
      membershipId: membership.id,
      reason: parsed.data.paused ? 'user' : 'user_resumed',
    },
  });
  const circle = await prisma.commuteCircle.findUnique({ where: { id } });
  const organisers = await prisma.circleMembership.findMany({
    where: {
      circleId: id,
      role: { in: [MembershipRole.organiser, MembershipRole.driver] },
    },
    include: { profile: { select: { userId: true } } },
  });
  const pauseLabel = parsed.data.paused ? 'paused their participation' : 'resumed their participation';
  for (const organiser of organisers) {
    if (organiser.profile.userId === req.userId) continue;
    await notifyUser({
      userId: organiser.profile.userId,
      type: NotificationType.system,
      title: parsed.data.paused ? 'Member paused participation' : 'Member resumed participation',
      body: `${profile.firstName} ${pauseLabel} in ${circle?.name ?? 'the Circle'}.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({ membership });
});

router.post('/:id/leave', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`circle-leave:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle leave attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'circle-leave' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const membership = await prisma.circleMembership.findUnique({
    where: { circleId_profileId: { circleId: id, profileId: profile.id } },
  });
  if (!membership) {
    res.status(404).json({ error: 'You are not a member of this circle' });
    return;
  }
  const memberships = await prisma.circleMembership.findMany({
    where: { circleId: id },
  });
  try {
    assertCanLeaveCircle(membership, memberships);
  } catch (error) {
    res.status(409).json({
      error: error instanceof Error
        ? error.message
        : 'You cannot leave this circle yet.',
    });
    return;
  }

  await prisma.circleMembership.delete({
    where: { id: membership.id },
  });
  const circle = await prisma.commuteCircle.findUnique({ where: { id } });
  if (circle?.backupDriverId === profile.id) {
    await prisma.commuteCircle.update({
      where: { id },
      data: { backupDriverId: null },
    });
  }
  const remaining = await prisma.circleMembership.count({ where: { circleId: id } });
  let archived = false;
  if (remaining === 0) {
    const emptyCircle = await prisma.commuteCircle.findUnique({ where: { id } });
    if (emptyCircle && canTransitionCircle(emptyCircle.state, 'archived')) {
      await prisma.commuteCircle.update({
        where: { id },
        data: { state: 'archived' },
      });
      archived = true;
      await recordEvent({
        type: 'circle_archived',
        actorUserId: req.userId,
        subjectType: 'circle',
        subjectId: id,
        payload: { reason: 'last_member_left', previousState: emptyCircle.state },
      });
    }
  }
  await recordEvent({
    type: 'membership_left',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: { remainingMembers: remaining, archived },
  });
  if (remaining > 0) {
    await notifyCircleMembersExcept(id, [req.userId], {
      title: 'Member left the Circle',
      body: `${profile.firstName} left ${circle?.name ?? 'the Circle'}.`,
    });
  }
  res.json({ left: true, remainingMembers: remaining, archived });
});

router.post('/:id/join', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`join:${req.userId}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(res, rate, 'Too many join attempts. Please wait a minute.', {
      actorUserId: req.userId,
      keyPrefix: 'join',
    });
    return;
  }
  const circle = await prisma.commuteCircle.findUnique({
    where: { id },
    include: { memberships: true, requests: true },
  });
  if (!circle) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  if (!isVerificationCurrent(profile, profile.worksite.workplace)) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_JOIN_MESSAGE });
    return;
  }
  if (profile.worksiteId !== circle.worksiteId) {
    res.status(403).json({ error: 'Join requests are limited to your worksite Circles.' });
    return;
  }
  const isMember = circle.memberships.some((m) => m.profileId === profile.id);
  if (isMember) {
    res.status(409).json({ error: 'Already a member' });
    return;
  }
  const existingPending = circle.requests.some(
    (r) => r.requesterId === req.userId && r.status === RequestStatus.pending,
  );
  if (existingPending) {
    res.status(409).json({ error: 'Join request already pending' });
    return;
  }
  const request = await prisma.commuteRequest.create({
    data: {
      circleId: circle.id,
      requesterId: req.userId!,
      type: RequestType.join,
      message: req.body.message ?? '',
    },
  });
  await recordEvent({
    type: 'membership_join_requested',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: circle.id,
    payload: { requestId: request.id },
  });
  const organisers = await prisma.circleMembership.findMany({
    where: {
      circleId: circle.id,
      role: { in: [MembershipRole.organiser, MembershipRole.driver] },
      paused: false,
    },
    include: { profile: true },
  });
  for (const organiser of organisers) {
    if (organiser.profile.userId === req.userId) continue;
    await notifyUser({
      userId: organiser.profile.userId,
      type: NotificationType.joinRequest,
      title: 'New Circle join request',
      body: `${profile.firstName} asked to join ${circle.name}.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.status(201).json({
    request: {
      ...request,
      requesterProfileId: profile.id,
      expiresAt: requestExpiresAt(request.createdAt),
    },
  });
});

router.post('/:id/accept', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`circle-accept:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle accept attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'circle-accept' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const schema = z.object({ requestId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }
  const circle = await prisma.commuteCircle.findUnique({
    where: { id },
    include: { memberships: true, requests: true },
  });
  if (!circle) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  if (!isVerificationCurrent(profile, profile.worksite.workplace)) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_ACCEPT_MESSAGE });
    return;
  }
  const isOrganiser = circle.memberships.some(
    (m) =>
      m.profileId === profile.id
      && (m.role === MembershipRole.organiser || m.role === MembershipRole.driver),
  );
  if (!isOrganiser && circle.memberships.length > 0) {
    res.status(403).json({ error: 'Only organisers can accept requests' });
    return;
  }
  const existingRequest = await prisma.commuteRequest.findUnique({
    where: { id: parsed.data.requestId },
    include: {
      requester: {
        include: { profile: { include: { worksite: { include: { workplace: true } } } } },
      },
    },
  });
  if (!existingRequest || existingRequest.circleId !== circle.id) {
    res.status(404).json({ error: 'Request not found' });
    return;
  }
  if (existingRequest.status !== RequestStatus.pending) {
    res.status(409).json({
      error: `Cannot accept a request that is ${existingRequest.status}.`,
    });
    return;
  }
  const requesterProfile = existingRequest.requester.profile;
  if (
    !requesterProfile
    || !isVerificationCurrent(requesterProfile, requesterProfile.worksite.workplace)
  ) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_JOINEE_MESSAGE });
    return;
  }
  assertRequestTransition(existingRequest.status, RequestStatus.accepted);
  const request = await prisma.commuteRequest.update({
    where: { id: parsed.data.requestId },
    data: { status: RequestStatus.accepted },
    include: { requester: { include: { profile: true } } },
  });
  if (request.requester.profile) {
    await prisma.circleMembership.upsert({
      where: {
        circleId_profileId: {
          circleId: circle.id,
          profileId: request.requester.profile.id,
        },
      },
      create: {
        circleId: circle.id,
        profileId: request.requester.profile.id,
        role: MembershipRole.passenger,
      },
      update: {},
    });
  }
  await recordEvent({
    type: 'membership_accepted',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: circle.id,
    payload: { requestId: request.id, requesterId: request.requesterId },
  });
  if (request.requesterId !== req.userId) {
    await notifyUser({
      userId: request.requesterId,
      type: NotificationType.joinRequest,
      title: 'Circle request accepted',
      body: `You have been added to ${circle.name}.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({ request });
});

router.post('/:id/decline', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`circle-decline:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many circle decline attempts. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'circle-decline' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const schema = z.object({ requestId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }
  const existingRequest = await prisma.commuteRequest.findUnique({
    where: { id: parsed.data.requestId },
  });
  if (!existingRequest || existingRequest.circleId !== id) {
    res.status(404).json({ error: 'Request not found' });
    return;
  }
  if (existingRequest.status !== RequestStatus.pending) {
    res.status(409).json({
      error: `Cannot decline a request that is ${existingRequest.status}.`,
    });
    return;
  }
  assertRequestTransition(existingRequest.status, RequestStatus.declined);
  const request = await prisma.commuteRequest.update({
    where: { id: parsed.data.requestId },
    data: { status: RequestStatus.declined },
  });
  await recordEvent({
    type: 'request_declined',
    actorUserId: req.userId,
    subjectType: 'commuteRequest',
    subjectId: request.id,
    payload: { circleId: id, requesterId: request.requesterId },
  });
  const circle = await prisma.commuteCircle.findUnique({
    where: { id },
    select: { name: true },
  });
  if (request.requesterId !== req.userId) {
    await notifyUser({
      userId: request.requesterId,
      type: NotificationType.joinRequest,
      title: 'Circle request declined',
      body: circle
        ? `Your request to join ${circle.name} was declined.`
        : 'Your Circle join request was declined.',
      priority: NotificationPriority.normal,
    });
  }
  res.json({ request });
});

router.put('/:id/pickup-stops', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const rate = checkRateLimit(`circle-pickup-stops:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many pickup stop updates. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'circle-pickup-stops' },
    );
    return;
  }
  const schema = z.object({
    stops: z.array(z.object({
      label: z.string().min(3).max(120).optional(),
      meetingPlaceId: z.string().min(3).max(64).nullable().optional(),
    })).min(1).max(6),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pickup stops' });
    return;
  }
  const access = await requireOrganiser(req.userId, id);
  if (!access.ok) {
    res.status(access.status).json({ error: access.error });
    return;
  }
  const resolved = resolvePickupStops(parsed.data.stops);
  if ('error' in resolved) {
    res.status(400).json({ error: resolved.error });
    return;
  }
  const circle = await prisma.commuteCircle.findUnique({
    where: { id },
    include: { memberships: true },
  });
  if (!circle) {
    res.status(404).json({ error: 'Circle not found' });
    return;
  }
  const seatCheck = pickupSeatCheck({
    seats: circle.seats,
    activeMemberCount: circle.memberships.filter((member) => !member.paused).length,
  });
  if (!seatCheck.ok) {
    res.status(409).json({
      error: 'This Circle has more active members than seats. Free a place before changing pickups.',
      seatCheck,
    });
    return;
  }
  const first = resolved[0];
  await prisma.$transaction(async (tx) => {
    await tx.circleMembership.updateMany({
      where: { circleId: id },
      data: { pickupStopId: null },
    });
    await tx.circlePickupStop.deleteMany({ where: { circleId: id } });
    for (const stop of resolved) {
      await tx.circlePickupStop.create({
        data: {
          circleId: id,
          sequence: stop.sequence,
          label: stop.label,
          meetingPlaceId: stop.meetingPlaceId,
          approxLatitude: stop.approxLatitude,
          approxLongitude: stop.approxLongitude,
        },
      });
    }
    await tx.commuteCircle.update({
      where: { id },
      data: {
        meetingPointLabel: first.label,
        meetingPlaceId: first.meetingPlaceId,
        meetingPlaceApproxLatitude: first.approxLatitude,
        meetingPlaceApproxLongitude: first.approxLongitude,
      },
    });
  });
  await recordEvent({
    type: 'circle_pickup_stops_updated',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: { stopCount: resolved.length },
  });
  const stops = await prisma.circlePickupStop.findMany({
    where: { circleId: id },
    orderBy: { sequence: 'asc' },
  });
  res.json({ pickupStops: stops, seatCheck });
});

router.post('/:id/my-pickup-stop', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const rate = checkRateLimit(`circle-my-pickup-stop:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many pickup stop choices. Try again shortly.',
      { actorUserId: req.userId, keyPrefix: 'circle-my-pickup-stop' },
    );
    return;
  }
  const schema = z.object({
    pickupStopId: z.string().min(1).nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pickup stop' });
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const membership = await prisma.circleMembership.findUnique({
    where: { circleId_profileId: { circleId: id, profileId: profile.id } },
  });
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can choose a pickup stop.' });
    return;
  }
  if (parsed.data.pickupStopId) {
    const stop = await prisma.circlePickupStop.findFirst({
      where: { id: parsed.data.pickupStopId, circleId: id },
    });
    if (!stop) {
      res.status(404).json({ error: 'Pickup stop not found' });
      return;
    }
  }
  const updated = await prisma.circleMembership.update({
    where: { id: membership.id },
    data: { pickupStopId: parsed.data.pickupStopId },
  });
  await recordEvent({
    type: 'membership_pickup_stop_updated',
    actorUserId: req.userId,
    subjectType: 'circle',
    subjectId: id,
    payload: { pickupStopId: updated.pickupStopId },
  });
  res.json({ pickupStopId: updated.pickupStopId });
});

export default router;
