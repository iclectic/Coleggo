import {
  AttendanceStatus,
  CommuteFeedbackTag,
  JourneyState,
  MembershipRole,
  NotificationPriority,
  NotificationType,
} from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordEvent } from '../lib/audit';
import { assertAttendanceTransition } from '../lib/attendanceStates';
import { tryAutoArriveAtWorksite } from '../lib/autoArriveAtWorksite';
import { tryAutoCompleteSettledJourney } from '../lib/autoCompleteSettledJourney';
import { tryAutoMarkJourneyUnderway } from '../lib/autoMarkJourneyUnderway';
import { composeThanksCostShareNudge } from '../lib/costShareSuggestion';
import {
  buildCommuteFeedbackTargets,
  commuteFeedbackExpiresAt,
  isCommuteFeedbackExpired,
  listCommuteFeedbackTagOptions,
} from '../lib/commuteFeedback';
import { completedTripContextRoute } from '../lib/tripDeepLink';
import {
  departureWindowForJourney,
  parseDepartureWindow,
} from '../lib/jobs/generateJourneys';
import {
  isSeatBoardJourneyClosed,
  isoWeekdayUtc,
  occupiedSeatCount,
  seatsLeft,
  utcDayBounds,
} from '../lib/seatBoard';
import { isPastWorkingDay, workingDayExpiresAt } from '../lib/workingDayExpiry';
import { withIdempotency } from '../lib/idempotency';
import {
  DRIVER_DELAY_MINUTE_PRESETS,
  PASSENGER_DELAY_MINUTE_PRESETS,
  areAllBoardedArrivedAtWorksite,
  areAllEligiblePassengersThanked,
  areAllTravellingPassengersBoarded,
  buildJourneyTripCard,
  composeDriverDelayLabel,
  composePassengerDelayLabel,
} from '../lib/journeyTripCard';
import {
  buildLocationSharePins,
  coarsenCoordinates,
} from '../lib/journeyLocationShare';
import { assertTransition } from '../lib/journeyStates';
import {
  completedJourneyArchiveAt,
  completedNextJourneyWindowStart,
  isCompletedJourneyPastArchiveWindow,
  normalizeCompletedJourneyArchiveWindowHours,
  normalizeCompletedNextJourneyWindowHours,
  pickEarliestActiveNextJourney,
  pickEarliestCompletedNextJourney,
  preferActiveNextJourney,
} from '../lib/nextJourney';
import { notifyUser } from '../lib/notifyUser';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import {
  normalizeRecentJourneyCursor,
  normalizeRecentJourneyLimit,
  normalizeRecentJourneyOffset,
  normalizeRecentJourneyStateFilter,
  nextRecentJourneyCursor,
  recentJourneyScheduledForWhere,
  recentJourneyStatesForFilter,
  resolveRecentJourneyCircleIds,
  resolveRecentJourneyScheduledForRange,
  toRecentJourneySummary,
  trimRecentJourneyOverfetch,
} from '../lib/recentJourneys';
import {
  WORKPLACE_VERIFICATION_REQUIRED_FOR_ARRIVED_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_LOOKING_PICKUP_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_LAST_CALL_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_READY_BOARD_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_BACKUP_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_DELAYED_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_DELAYED_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_SKIP_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_ENROUTE_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_FEEDBACK_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_PICKUP_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_UNDERWAY_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_WAITING_PICKUP_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_LOCATION_SHARE_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_SPOTTED_VEHICLE_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_WALKING_PICKUP_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_BOARDED_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_WORKSITE_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_WORKSITE_ARRIVED_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_COMPLETE_MESSAGE,
  WORKPLACE_VERIFICATION_REQUIRED_FOR_THANKS_MESSAGE,
  isVerificationCurrent,
} from '../lib/workplaceAccess';
import { paramId, requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

const driverDelayBodySchema = z.object({
  minutes: z.number().int().refine(
    (value) => (DRIVER_DELAY_MINUTE_PRESETS as readonly number[]).includes(value),
    { message: 'Delay minutes must be one of 5, 10, 15, 20 or 30.' },
  ),
});

const passengerDelayBodySchema = z.object({
  minutes: z.number().int().refine(
    (value) => (PASSENGER_DELAY_MINUTE_PRESETS as readonly number[]).includes(value),
    { message: 'Delay minutes must be one of 5, 10, 15, 20 or 30.' },
  ),
});

const commuteFeedbackBodySchema = z.object({
  aboutProfileId: z.string().min(1),
  tags: z
    .array(z.nativeEnum(CommuteFeedbackTag))
    .min(1, 'Choose at least one feedback tag.')
    .max(3, 'Choose at most three feedback tags.'),
});

const refreshReadinessBodySchema = z.object({
  signalKey: z
    .enum([
      'walkingToPickupAt',
      'waitingAtPickupAt',
      'spottedVehicleAt',
      'boardedAt',
    ])
    .optional(),
});

const refreshDelayBodySchema = z.object({
  role: z.enum(['driver', 'passenger']),
});

const refreshFeedbackBodySchema = z.object({
  aboutProfileId: z.string().min(1).optional(),
});

const clearFeedbackBodySchema = z.object({
  aboutProfileId: z.string().min(1).optional(),
});

/**
 * Conflict rule for attendance: server upsert wins. Clients may queue offline
 * confirmations and replay with Idempotency-Key; the latest accepted server
 * write updates Attendance.updatedAt.
 */

const journeyDetailInclude = {
  circle: {
    include: {
      memberships: { include: { profile: true } },
      worksite: { include: { workplace: true } },
    },
  },
  attendances: { include: { profile: true } },
  cancellations: true,
  feedback: {
    select: {
      fromProfileId: true,
      aboutProfileId: true,
      updatedAt: true,
      tags: true,
    },
  },
} as const;

/**
 * Same-day colleague rides at the caller's worksite, with seats still open.
 * Exact home addresses are never included.
 */
router.get('/seat-board', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`journeys-next:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'journeys-next' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_MESSAGE });
    return;
  }

  const now = new Date();
  const { start, end } = utcDayBounds(now);
  const weekday = isoWeekdayUtc(now);
  const circles = await prisma.commuteCircle.findMany({
    where: {
      worksiteId: profile.worksiteId,
      state: { in: ['active', 'forming', 'full'] },
    },
    include: {
      memberships: {
        where: { paused: false },
        include: { profile: { select: { id: true, firstName: true } } },
      },
      journeys: {
        where: {
          scheduledFor: { gte: start, lt: end },
        },
        include: {
          attendances: { select: { profileId: true, status: true } },
        },
        orderBy: { scheduledFor: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  });

  const rides = circles.flatMap((circle) => {
    const memberProfileIds = circle.memberships.map((member) => member.profileId);
    const viewerMembership = circle.memberships.find(
      (member) => member.profileId === profile.id,
    );
    const directions: Array<'outbound' | 'returning'> = [];
    if (circle.days.includes(weekday)) directions.push('outbound');
    const outboundWindow = parseDepartureWindow(circle.departureWindow);
    const returnWindow = circle.returnDepartureWindow
      ? parseDepartureWindow(circle.returnDepartureWindow)
      : null;
    const previousWeekday = weekday === 1 ? 7 : weekday - 1;
    const returnDueToday = Boolean(
      returnWindow &&
        outboundWindow &&
        (returnWindow.start < outboundWindow.start
          ? circle.days.includes(previousWeekday)
          : circle.days.includes(weekday)),
    );
    if (
      returnDueToday ||
      circle.journeys.some((journey) => journey.direction === 'returning')
    ) {
      directions.push('returning');
    }

    return directions.flatMap((direction) => {
      const journey =
        circle.journeys.find((item) => item.direction === direction) ?? null;
      if (isSeatBoardJourneyClosed(journey?.state)) return [];
      if (direction === 'returning' && !circle.returnDepartureWindow && !journey) {
        return [];
      }
      const occupiedCount = occupiedSeatCount(
        memberProfileIds,
        journey?.attendances ?? null,
      );
      const travellingCount = journey
        ? journey.attendances.filter((row) => row.status === AttendanceStatus.travelling).length
        : circle.memberships.filter((member) => member.role === MembershipRole.passenger).length;
      const driver = circle.memberships.find(
        (member) =>
          member.profile.id === journey?.driverId ||
          member.role === MembershipRole.driver ||
          member.role === MembershipRole.organiser,
      );
      return [{
        circleId: circle.id,
        circleName: circle.name,
        journeyId: journey?.id ?? null,
        scheduledFor: (journey?.scheduledFor ?? start).toISOString(),
        departureWindow: departureWindowForJourney(circle, direction),
        direction,
        meetingPointLabel: circle.meetingPointLabel,
        driverFirstName: driver?.profile.firstName ?? null,
        seats: circle.seats,
        travellingCount,
        seatsLeft: seatsLeft(circle.seats, occupiedCount),
        viewerIsMember: Boolean(viewerMembership),
        state: journey?.state ?? circle.state,
      }];
    });
  }).sort((a, b) => a.departureWindow.localeCompare(b.departureWindow));

  res.json({
    note:
      'Same-day colleague rides to and from your worksite. A member who is not travelling frees a place. Exact home addresses are never shown.',
    day: start.toISOString(),
    rides,
  });
});

router.get('/next', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`journeys-next:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'journeys-next' },
    );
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
  const memberships = await prisma.circleMembership.findMany({
    where: { profileId: profile.id, paused: false },
    select: { circleId: true },
  });
  const circleIds = [...new Set(memberships.map((member) => member.circleId))];
  const completedWindowHours = normalizeCompletedNextJourneyWindowHours(
    profile.worksite?.workplace?.completedNextJourneyWindowHours,
  );
  if (circleIds.length === 0) {
    res.json({
      journey: null,
      journeys: [],
      circleCount: 0,
      completedNextJourneyWindowHours: completedWindowHours,
    });
    return;
  }
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const completedWindowStart = completedNextJourneyWindowStart(
    new Date(),
    completedWindowHours,
  );
  const activeCandidates = await prisma.journeyOccurrence.findMany({
    where: {
      circleId: { in: circleIds },
      state: {
        in: [
          JourneyState.scheduled,
          JourneyState.awaitingConfirmation,
          JourneyState.confirmed,
        ],
      },
    },
    orderBy: { scheduledFor: 'asc' },
    include: journeyDetailInclude,
  });
  const activeJourney = pickEarliestActiveNextJourney(activeCandidates);
  const completedCandidates = activeJourney
    ? []
    : await prisma.journeyOccurrence.findMany({
      where: {
        circleId: { in: circleIds },
        state: JourneyState.completed,
        scheduledFor: { gte: startOfToday },
        driverMarkedCompleteAt: { gte: completedWindowStart },
      },
      orderBy: { scheduledFor: 'asc' },
      include: journeyDetailInclude,
    });
  const completedToday = pickEarliestCompletedNextJourney(completedCandidates);
  const journey = preferActiveNextJourney(activeJourney, completedToday);
  const candidatePool = activeJourney
    ? activeCandidates
    : completedCandidates;
  if (!journey) {
    res.json({
      journey: null,
      journeys: [],
      circleCount: circleIds.length,
      completedNextJourneyWindowHours: completedWindowHours,
    });
    return;
  }
  const orderedCandidates = [
    journey,
    ...candidatePool.filter((item) => item.id !== journey.id),
  ];
  const journeys = [];
  for (const candidate of orderedCandidates) {
    journeys.push(await toJourneyDto(candidate, profile.id));
  }
  res.json({
    journey: journeys[0] ?? null,
    journeys,
    circleCount: circleIds.length,
    completedNextJourneyWindowHours: completedWindowHours,
  });
});

router.get('/recent', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`journeys-recent:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey history reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'journeys-recent' },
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
  const limit = normalizeRecentJourneyLimit(
    typeof req.query.limit === 'string' ? Number(req.query.limit) : null,
  );
  const stateFilter = normalizeRecentJourneyStateFilter(
    typeof req.query.state === 'string' ? req.query.state : null,
  );
  const allowedStates = recentJourneyStatesForFilter(stateFilter);
  const cursor = normalizeRecentJourneyCursor(
    typeof req.query.cursor === 'string' ? req.query.cursor : null,
  );
  const offset = cursor
    ? 0
    : normalizeRecentJourneyOffset(
      typeof req.query.offset === 'string' ? Number(req.query.offset) : null,
    );
  const memberships = await prisma.circleMembership.findMany({
    where: { profileId: profile.id },
    select: { circleId: true },
  });
  const memberCircleIds = [...new Set(memberships.map((member) => member.circleId))];
  const { circleIds, circleId: requestedCircleId } = resolveRecentJourneyCircleIds(
    memberCircleIds,
    typeof req.query.circleId === 'string' ? req.query.circleId : null,
  );
  const dateRange = resolveRecentJourneyScheduledForRange({
    from: typeof req.query.from === 'string' ? req.query.from : null,
    to: typeof req.query.to === 'string' ? req.query.to : null,
  });
  const scheduledFor = recentJourneyScheduledForWhere(dateRange);
  const fromIso = dateRange.from?.toISOString() ?? null;
  const toIso = dateRange.to?.toISOString() ?? null;
  if (circleIds.length === 0) {
    res.json({
      journeys: [],
      limit,
      offset,
      cursor: null,
      state: stateFilter,
      circleId: requestedCircleId,
      from: fromIso,
      to: toIso,
      hasMore: false,
      nextOffset: null,
      nextCursor: null,
      circleCount: memberCircleIds.length,
    });
    return;
  }
  // Prefer keyset cursor paging; keep offset for older clients.
  let pageCursor = cursor;
  if (pageCursor) {
    const cursorRow = await prisma.journeyOccurrence.findFirst({
      where: {
        id: pageCursor,
        circleId: { in: circleIds },
        state: { in: allowedStates },
        ...(scheduledFor ? { scheduledFor } : {}),
      },
      select: { id: true },
    });
    if (!cursorRow) {
      pageCursor = null;
    }
  }
  const rows = await prisma.journeyOccurrence.findMany({
    where: {
      circleId: { in: circleIds },
      state: { in: allowedStates },
      ...(scheduledFor ? { scheduledFor } : {}),
    },
    orderBy: [
      { driverMarkedCompleteAt: 'desc' },
      { scheduledFor: 'desc' },
      { id: 'desc' },
    ],
    ...(pageCursor
      ? { cursor: { id: pageCursor }, skip: 1 }
      : { skip: offset }),
    take: limit + 1,
    include: {
      circle: {
        include: {
          worksite: { include: { workplace: true } },
        },
      },
    },
  });
  const page = trimRecentJourneyOverfetch(
    rows,
    limit,
    pageCursor ? 0 : offset,
  );
  const recent = page.items.map((journey) =>
    toRecentJourneySummary({
      id: journey.id,
      scheduledFor: journey.scheduledFor,
      state: journey.state,
      driverMarkedCompleteAt: journey.driverMarkedCompleteAt,
      circleId: journey.circleId,
      circleName: journey.circle.name,
      worksiteName: journey.circle.worksite?.name ?? null,
      workplaceName: journey.circle.worksite?.workplace?.name ?? null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    }),
  );
  const nextCursor = nextRecentJourneyCursor(recent, page.hasMore);
  res.json({
    journeys: recent.map((journey) => ({
      id: journey.id,
      scheduledFor: journey.scheduledFor.toISOString(),
      state: journey.state,
      driverMarkedCompleteAt: journey.driverMarkedCompleteAt?.toISOString() ?? null,
      circleId: journey.circleId,
      circleName: journey.circleName,
      worksiteName: journey.worksiteName,
      workplaceName: journey.workplaceName,
      meetingPointLabel: journey.meetingPointLabel,
    })),
    limit: page.limit,
    offset: page.offset,
    cursor: pageCursor,
    state: stateFilter,
    circleId: requestedCircleId,
    from: fromIso,
    to: toIso,
    hasMore: page.hasMore,
    nextOffset: page.hasMore && !pageCursor ? page.offset + page.limit : null,
    nextCursor,
    circleCount: memberCircleIds.length,
  });
});

router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const rate = checkRateLimit(`journeys-detail:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey detail reads. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'journeys-detail' },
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
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: journeyDetailInclude,
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership) {
    res.status(403).json({ error: 'You are not a member of this Circle journey.' });
    return;
  }
  res.json({
    journey: await toJourneyDto(journey, profile.id),
  });
});

router.post('/:id/confirm', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const schema = z.object({ status: z.nativeEnum(AttendanceStatus) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status' });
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({ where: { id } });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot update attendance while the journey is ${journey.state}.`,
    });
    return;
  }

  const rate = checkRateLimit(`confirm:${req.userId}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(res, rate, 'Too many confirmation attempts. Please wait a minute.', {
      actorUserId: req.userId,
      keyPrefix: 'confirm',
    });
    return;
  }

  const existingAttendance = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existingAttendance) {
    try {
      assertAttendanceTransition(existingAttendance.status, parsed.data.status);
    } catch {
      res.status(409).json({
        error: `Cannot move attendance from ${existingAttendance.status} to ${parsed.data.status}.`,
      });
      return;
    }
  }

  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: { journeyId: id, profileId: profile.id, status: parsed.data.status },
    update: { status: parsed.data.status },
    include: { journey: { include: { circle: true } } },
  });

  if (journey.state === JourneyState.scheduled || journey.state === JourneyState.awaitingConfirmation) {
    try {
      assertTransition(journey.state, JourneyState.confirmed);
      await prisma.journeyOccurrence.update({
        where: { id },
        data: { state: JourneyState.confirmed },
      });
    } catch {
      // Keep existing state if transition is not allowed.
    }
  }

  await recordEvent({
    type: 'attendance_confirmed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: { status: parsed.data.status, attendanceId: attendance.id },
  });

  const peers = await prisma.circleMembership.findMany({
    where: {
      circleId: journey.circleId,
      profileId: { not: profile.id },
      paused: false,
    },
    include: { profile: true },
  });
  for (const peer of peers) {
    await notifyUser({
      userId: peer.profile.userId,
      type: NotificationType.journeyConfirmation,
      title: 'Circle attendance updated',
      body: `${profile.firstName} confirmed their journey response.`,
      priority: NotificationPriority.normal,
    });
  }

  res.json({ attendance });
});

router.post('/:id/acknowledge-meeting-point', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`pickup-ack:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many pickup acknowledgements. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'pickup-ack' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: { circle: true },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'This Circle has not set an agreed pickup point yet.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot acknowledge pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  const membership = await prisma.circleMembership.findUnique({
    where: {
      circleId_profileId: { circleId: journey.circleId, profileId: profile.id },
    },
  });
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can acknowledge the pickup point.' });
    return;
  }
  const acknowledgedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.unsure,
      meetingPointAcknowledgedAt: acknowledgedAt,
    },
    update: { meetingPointAcknowledgedAt: acknowledgedAt },
  });
  await recordEvent({
    type: 'journey_meeting_point_acknowledged',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
    },
  });
  res.json({
    acknowledged: true,
    meetingPointLabel: journey.circle.meetingPointLabel,
    acknowledgedAt: attendance.meetingPointAcknowledgedAt,
  });
});

/**
 * Clear a previous pickup acknowledgement before later passenger signals.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-acknowledge-meeting-point', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`pickup-ack:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many pickup acknowledgements. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'pickup-ack' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear pickup acknowledgement after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear pickup acknowledgement.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (
    existing?.walkingToPickupAt
    || existing?.waitingAtPickupAt
    || existing?.boardedAt
    || existing?.spottedVehicleAt
    || existing?.passengerDelayedAt
    || existing?.passengerDelayMinutes != null
  ) {
    res.status(409).json({
      error: 'Cannot clear pickup acknowledgement after a later passenger signal.',
    });
    return;
  }
  if (!existing?.meetingPointAcknowledgedAt) {
    res.json({
      acknowledged: false,
      alreadyCleared: true,
      acknowledgedAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      meetingPointAcknowledgedAt: null,
    },
  });
  await recordEvent({
    type: 'journey_meeting_point_ack_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      previousMeetingPointAcknowledgedAt: existing.meetingPointAcknowledgedAt.toISOString(),
    },
  });
  res.json({
    acknowledged: false,
    alreadyCleared: false,
    acknowledgedAt: attendance.meetingPointAcknowledgedAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * One-tap reconfirm of a pickup acknowledgement.
 * Re-stamps meetingPointAcknowledgedAt without inventing live GPS.
 */
router.post('/:id/refresh-ack-signal', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`refresh-ack:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many acknowledgement refreshes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'refresh-ack' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot refresh pickup acknowledgement while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt || journey.driverMarkedCompleteAt) {
    res.status(409).json({
      error: 'Cannot refresh pickup acknowledgement after arrival at worksite or completion.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({
      error: 'Only an active Circle member can refresh their pickup acknowledgement.',
    });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.meetingPointAcknowledgedAt) {
    res.status(409).json({
      error: 'No pickup acknowledgement is available to refresh.',
    });
    return;
  }
  if (
    existing.walkingToPickupAt
    || existing.waitingAtPickupAt
    || existing.boardedAt
    || existing.spottedVehicleAt
    || existing.passengerDelayedAt
    || existing.passengerDelayMinutes != null
  ) {
    res.status(409).json({
      error: 'Cannot refresh pickup acknowledgement after a later passenger signal.',
    });
    return;
  }
  const refreshedAt = new Date();
  const attendance = await prisma.attendance.update({
    where: { id: existing.id },
    data: { meetingPointAcknowledgedAt: refreshedAt },
  });
  await recordEvent({
    type: 'journey_ack_signal_refreshed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      refreshedAt: refreshedAt.toISOString(),
    },
  });
  res.json({
    refreshed: true,
    acknowledged: true,
    refreshedAt: refreshedAt.toISOString(),
    acknowledgedAt: attendance.meetingPointAcknowledgedAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Manual passenger/member signal: waiting at the agreed public pickup.
 * Not live GPS; driver sees readiness without continuous location sharing.
 */
/**
 * Manual passenger/member signal: on the way to the agreed public pickup.
 * Not live GPS; driver sees who has started walking or travelling to the landmark.
 */
router.post('/:id/walking-to-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`walking-pickup:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many on-the-way-to-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'walking-pickup' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_WALKING_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'This Circle has not set an agreed pickup point yet.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark on the way to pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark on the way to pickup after the commute has arrived at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can mark on the way to pickup.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.walkingToPickupAt) {
    res.json({
      walking: true,
      alreadyMarked: true,
      walkingToPickupAt: existing.walkingToPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const walkingAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.unsure,
      meetingPointAcknowledgedAt: walkingAt,
      walkingToPickupAt: walkingAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
    update: {
      walkingToPickupAt: walkingAt,
      meetingPointAcknowledgedAt: existing?.meetingPointAcknowledgedAt ?? walkingAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_walking_to_pickup',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      walkingToPickupAt: walkingAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague on the way to pickup',
      body: `${profile.firstName} is on the way to ${journey.circle.meetingPointLabel}. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    walking: true,
    alreadyMarked: false,
    walkingToPickupAt: attendance.walkingToPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous on-the-way-to-pickup signal before waiting or boarding.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-walking-to-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`walking-pickup:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many on-the-way-to-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'walking-pickup' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_WALKING_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear on-the-way-to-pickup after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear on the way to pickup.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.waitingAtPickupAt || existing?.boardedAt) {
    res.status(409).json({
      error: 'Cannot clear on-the-way-to-pickup after waiting or boarding.',
    });
    return;
  }
  if (!existing?.walkingToPickupAt) {
    res.json({
      walking: false,
      alreadyCleared: true,
      walkingToPickupAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      walkingToPickupAt: null,
    },
  });
  await recordEvent({
    type: 'journey_walking_to_pickup_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      previousWalkingToPickupAt: existing.walkingToPickupAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'On the way to pickup cleared',
      body: `${profile.firstName} cleared the on-the-way-to-pickup signal. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    walking: false,
    alreadyCleared: false,
    walkingToPickupAt: attendance.walkingToPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

router.post('/:id/waiting-at-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`waiting-pickup:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many waiting-at-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'waiting-pickup' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_WAITING_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'This Circle has not set an agreed pickup point yet.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark waiting at pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark waiting at pickup after the commute has arrived at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can mark waiting at pickup.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.waitingAtPickupAt) {
    res.json({
      waiting: true,
      alreadyMarked: true,
      waitingAtPickupAt: existing.waitingAtPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const waitingAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.unsure,
      meetingPointAcknowledgedAt: waitingAt,
      walkingToPickupAt: waitingAt,
      waitingAtPickupAt: waitingAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
    update: {
      waitingAtPickupAt: waitingAt,
      walkingToPickupAt: existing?.walkingToPickupAt ?? waitingAt,
      meetingPointAcknowledgedAt: existing?.meetingPointAcknowledgedAt ?? waitingAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_waiting_at_pickup',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      waitingAtPickupAt: waitingAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague waiting at pickup',
      body: `${profile.firstName} is waiting at ${journey.circle.meetingPointLabel}. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    waiting: true,
    alreadyMarked: false,
    waitingAtPickupAt: attendance.waitingAtPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous waiting-at-pickup signal before boarding.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-waiting-at-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`waiting-pickup:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many waiting-at-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'waiting-pickup' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_WAITING_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear waiting at pickup after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear waiting at pickup.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.boardedAt) {
    res.status(409).json({
      error: 'Cannot clear waiting at pickup after boarding.',
    });
    return;
  }
  if (!existing?.waitingAtPickupAt) {
    res.json({
      waiting: false,
      alreadyCleared: true,
      waitingAtPickupAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      waitingAtPickupAt: null,
    },
  });
  await recordEvent({
    type: 'journey_waiting_at_pickup_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      previousWaitingAtPickupAt: existing.waitingAtPickupAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Waiting at pickup cleared',
      body: `${profile.firstName} cleared the waiting-at-pickup signal. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    waiting: false,
    alreadyCleared: false,
    waitingAtPickupAt: attendance.waitingAtPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Manual passenger/member signal: can see the driver’s vehicle at the agreed public pickup.
 * Uses Circle vehicle details for recognition; not live GPS or camera scan.
 */
router.post('/:id/spotted-vehicle', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`spot-vehicle:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many spotted-vehicle signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'spot-vehicle' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_SPOTTED_VEHICLE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'This Circle has not set an agreed pickup point yet.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark spotted vehicle while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark spotted vehicle after the commute has arrived at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can mark that they can see the vehicle.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.status === AttendanceStatus.notTravelling) {
    res.status(409).json({
      error: 'Clear your skip today before marking that you can see the vehicle.',
    });
    return;
  }
  if (existing?.spottedVehicleAt) {
    res.json({
      spotted: true,
      alreadyMarked: true,
      spottedVehicleAt: existing.spottedVehicleAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const spottedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.unsure,
      meetingPointAcknowledgedAt: spottedAt,
      walkingToPickupAt: spottedAt,
      waitingAtPickupAt: spottedAt,
      spottedVehicleAt: spottedAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
    update: {
      spottedVehicleAt: spottedAt,
      waitingAtPickupAt: existing?.waitingAtPickupAt ?? spottedAt,
      walkingToPickupAt: existing?.walkingToPickupAt ?? spottedAt,
      meetingPointAcknowledgedAt: existing?.meetingPointAcknowledgedAt ?? spottedAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_spotted_vehicle',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      spottedVehicleAt: spottedAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague can see the vehicle',
      body: `${profile.firstName} can see the vehicle at ${journey.circle.meetingPointLabel}. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    spotted: true,
    alreadyMarked: false,
    spottedVehicleAt: attendance.spottedVehicleAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous can-see-the-vehicle signal before worksite arrival.
 */
router.post('/:id/clear-spotted-vehicle', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`spot-vehicle:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many spotted-vehicle signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'spot-vehicle' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_SPOTTED_VEHICLE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear spotted vehicle after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear spotted vehicle.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.spottedVehicleAt) {
    res.json({
      spotted: false,
      alreadyCleared: true,
      spottedVehicleAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      spottedVehicleAt: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_spotted_vehicle_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      previousSpottedVehicleAt: existing.spottedVehicleAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Spotted vehicle cleared',
      body: `${profile.firstName} cleared the can-see-the-vehicle signal at pickup. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    spotted: false,
    alreadyCleared: false,
    spottedVehicleAt: attendance.spottedVehicleAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Manual passenger/member signal: boarded the shared commute at pickup.
 * Not live GPS; driver and colleagues see who has got in without continuous location sharing.
 */
router.post('/:id/boarded', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-boarded:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many boarded signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-boarded' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_BOARDED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'This Circle has not set an agreed pickup point yet.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark boarded while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark boarded after the commute has arrived at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can mark that they have boarded.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.boardedAt) {
    res.json({
      boarded: true,
      alreadyMarked: true,
      boardedAt: existing.boardedAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const boardedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.travelling,
      meetingPointAcknowledgedAt: boardedAt,
      walkingToPickupAt: boardedAt,
      waitingAtPickupAt: boardedAt,
      boardedAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
    update: {
      boardedAt,
      status: AttendanceStatus.travelling,
      meetingPointAcknowledgedAt: existing?.meetingPointAcknowledgedAt ?? boardedAt,
      walkingToPickupAt: existing?.walkingToPickupAt ?? boardedAt,
      waitingAtPickupAt: existing?.waitingAtPickupAt ?? boardedAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_boarded',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      boardedAt: boardedAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague boarded',
      body: `${profile.firstName} has boarded at ${journey.circle.meetingPointLabel}. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  const journeyAttendances = await prisma.attendance.findMany({
    where: { journeyId: id },
    select: {
      profileId: true,
      boardedAt: true,
      status: true,
    },
  });
  const allTravellingBoarded =
    !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt
    && areAllTravellingPassengersBoarded({
      driverProfileId,
      attendances: journeyAttendances,
    });
  let driverAutoUnderway = false;
  let driverUnderwayToWorksiteAt = journey.driverUnderwayToWorksiteAt;
  if (allTravellingBoarded) {
    await recordEvent({
      type: 'journey_all_travelling_boarded',
      actorUserId: req.userId,
      subjectType: 'journey',
      subjectId: id,
      payload: {
        attendanceId: attendance.id,
        boardedAt: boardedAt.toISOString(),
      },
    });
    const autoUnderway = await tryAutoMarkJourneyUnderway(prisma, {
      journeyId: id,
      state: journey.state,
      driverId: journey.driverId,
      driverUnderwayToWorksiteAt: journey.driverUnderwayToWorksiteAt,
      driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
      memberships: journey.circle.memberships,
      attendances: journeyAttendances,
      actorUserId: req.userId,
      actorProfileId: profile.id,
      now: boardedAt,
    });
    driverAutoUnderway = autoUnderway.autoUnderway;
    driverUnderwayToWorksiteAt =
      autoUnderway.underwayAt ?? journey.driverUnderwayToWorksiteAt;
    if (!autoUnderway.autoUnderway) {
      for (const member of journey.circle.memberships) {
        if (member.profileId === profile.id || member.paused) continue;
        const isDriverRecipient =
          member.profileId === driverProfileId
          || member.role === MembershipRole.organiser
          || member.role === MembershipRole.driver
          || member.role === MembershipRole.backupDriver;
        if (!isDriverRecipient) continue;
        await notifyUser({
          userId: member.profile.userId,
          type: NotificationType.system,
          title: 'All travelling colleagues boarded',
          body:
            'All travelling colleagues have boarded. Mark commute underway when ready. This is a manual signal, not live GPS.',
          priority: NotificationPriority.actionRequired,
        });
      }
    }
  }
  res.json({
    boarded: true,
    alreadyMarked: false,
    boardedAt: attendance.boardedAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
    allTravellingBoarded,
    driverAutoUnderway,
    driverUnderwayToWorksiteAt,
  });
});

/**
 * Manual passenger signal: arrived at worksite after the shared commute.
 * Not live GPS; colleagues see who has arrived without continuous location sharing.
 */
router.post('/:id/passenger-arrive-at-worksite', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-worksite:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many worksite arrival signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-worksite' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_WORKSITE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark worksite arrival while the journey is ${journey.state}.`,
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can mark worksite arrival.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.status === AttendanceStatus.notTravelling) {
    res.status(409).json({
      error: 'Cannot mark worksite arrival after skipping this pickup.',
    });
    return;
  }
  if (
    !existing?.boardedAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt
  ) {
    res.status(409).json({
      error:
        'Mark worksite arrival after boarding, once the commute is underway, or after the driver has arrived.',
    });
    return;
  }
  if (existing?.passengerArrivedAtWorksiteAt) {
    res.json({
      arrivedAtWorksite: true,
      alreadyMarked: true,
      passengerArrivedAtWorksiteAt: existing.passengerArrivedAtWorksiteAt,
    });
    return;
  }
  const arrivedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.travelling,
      boardedAt: arrivedAt,
      passengerArrivedAtWorksiteAt: arrivedAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
    update: {
      passengerArrivedAtWorksiteAt: arrivedAt,
      status: AttendanceStatus.travelling,
      boardedAt: existing?.boardedAt ?? arrivedAt,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_arrived_worksite',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      passengerArrivedAtWorksiteAt: arrivedAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague arrived at worksite',
      body: `${profile.firstName} has marked arrival at worksite. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  const journeyAttendances = await prisma.attendance.findMany({
    where: { journeyId: id },
    select: {
      boardedAt: true,
      passengerArrivedAtWorksiteAt: true,
      status: true,
    },
  });
  const allBoardedArrived =
    !journey.driverArrivedAtWorksiteAt
    && areAllBoardedArrivedAtWorksite(journeyAttendances);
  let driverAutoArrivedAtWorksite = false;
  let driverArrivedAtWorksiteAt = journey.driverArrivedAtWorksiteAt;
  if (allBoardedArrived) {
    await recordEvent({
      type: 'journey_all_boarded_arrived_worksite',
      actorUserId: req.userId,
      subjectType: 'journey',
      subjectId: id,
      payload: {
        attendanceId: attendance.id,
        passengerArrivedAtWorksiteAt: arrivedAt.toISOString(),
      },
    });
    const autoArrive = await tryAutoArriveAtWorksite(prisma, {
      journeyId: id,
      state: journey.state,
      driverId: journey.driverId,
      driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
      driverUnderwayToWorksiteAt: journey.driverUnderwayToWorksiteAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
      memberships: journey.circle.memberships,
      attendances: journeyAttendances,
      actorUserId: req.userId,
      actorProfileId: profile.id,
      now: arrivedAt,
    });
    driverAutoArrivedAtWorksite = autoArrive.autoArrived;
    driverArrivedAtWorksiteAt = autoArrive.arrivedAt ?? journey.driverArrivedAtWorksiteAt;
    if (!autoArrive.autoArrived) {
      for (const member of journey.circle.memberships) {
        if (member.profileId === profile.id || member.paused) continue;
        const isDriverRecipient =
          member.profileId === driverProfileId
          || member.role === MembershipRole.organiser
          || member.role === MembershipRole.driver
          || member.role === MembershipRole.backupDriver;
        if (!isDriverRecipient) continue;
        await notifyUser({
          userId: member.profile.userId,
          type: NotificationType.system,
          title: 'All colleagues marked worksite arrival',
          body:
            'All boarded colleagues have marked arrival at worksite. Confirm arrived at worksite when ready. This is a manual signal, not live GPS.',
          priority: NotificationPriority.actionRequired,
        });
      }
    }
  }
  res.json({
    arrivedAtWorksite: true,
    alreadyMarked: false,
    passengerArrivedAtWorksiteAt: attendance.passengerArrivedAtWorksiteAt,
    allBoardedArrivedAtWorksite: allBoardedArrived,
    driverAutoArrivedAtWorksite,
    driverArrivedAtWorksiteAt,
  });
});

/**
 * Clear a previous boarded signal before worksite arrival.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-boarded', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-boarded:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many boarded signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-boarded' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_BOARDED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear boarded after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear boarded.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.boardedAt) {
    res.json({
      boarded: false,
      alreadyCleared: true,
      boardedAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      boardedAt: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_boarded_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      previousBoardedAt: existing.boardedAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Boarded signal cleared',
      body: `${profile.firstName} cleared the boarded signal. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    boarded: false,
    alreadyCleared: false,
    boardedAt: attendance.boardedAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous passenger arrived-at-worksite signal.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-passenger-arrive-at-worksite', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-worksite:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many worksite arrival signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-worksite' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_WORKSITE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear worksite arrival.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.passengerArrivedAtWorksiteAt) {
    res.json({
      arrivedAtWorksite: false,
      alreadyCleared: true,
      passengerArrivedAtWorksiteAt: null,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      passengerArrivedAtWorksiteAt: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_arrived_worksite_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      previousPassengerArrivedAtWorksiteAt:
        existing.passengerArrivedAtWorksiteAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Worksite arrival cleared',
      body: `${profile.firstName} cleared arrival at worksite. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    arrivedAtWorksite: false,
    alreadyCleared: false,
    passengerArrivedAtWorksiteAt: attendance.passengerArrivedAtWorksiteAt,
  });
});

/**
 * Manual driver signal: heading to the agreed public pickup.
 * Not live GPS; colleagues see plan times plus this status on the trip card.
 */
router.post('/:id/depart-for-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`driver-enroute:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many heading-to-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'driver-enroute' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_ENROUTE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'Set an agreed pickup point before marking heading to pickup.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark heading to pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark heading to pickup.',
    });
    return;
  }
  if (journey.driverDepartedForPickupAt) {
    res.json({
      enRoute: true,
      alreadyMarked: true,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const departedAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverDepartedForPickupAt: departedAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_driver_enroute',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      driverDepartedForPickupAt: departedAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Driver heading to pickup',
      body: `${profile.firstName} is heading to ${journey.circle.meetingPointLabel}. Planned times are still the Circle timetable, not live traffic ETA.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    enRoute: true,
    alreadyMarked: false,
    driverDepartedForPickupAt: updated.driverDepartedForPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous heading-to-pickup signal before arrival or later pickup stages.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-depart-for-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`driver-enroute:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many heading-to-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'driver-enroute' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_ENROUTE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.driverArrivedAtPickupAt
    || journey.driverLookingAtPickupAt
    || journey.driverLastCallAt
    || journey.driverReadyToBoardAt
    || journey.driverUnderwayToWorksiteAt
    || journey.driverArrivedAtWorksiteAt
  ) {
    res.status(409).json({
      error: 'Cannot clear heading to pickup after a later trip stage has been marked.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear heading to pickup.',
    });
    return;
  }
  if (!journey.driverDepartedForPickupAt) {
    res.json({
      enRoute: false,
      alreadyCleared: true,
      driverDepartedForPickupAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverDepartedForPickupAt: null,
    },
  });
  await recordEvent({
    type: 'journey_driver_enroute_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      previousDriverDepartedForPickupAt: journey.driverDepartedForPickupAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Heading to pickup cleared',
      body: `${profile.firstName} cleared the heading-to-pickup signal. Planned Circle times still apply; this is not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    enRoute: false,
    alreadyCleared: false,
    driverDepartedForPickupAt: updated.driverDepartedForPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * One-tap reconfirm: refresh the current progress mark timestamp without clearing it.
 * Manual only; not live GPS.
 */
router.post('/:id/refresh-progress-signal', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`refresh-progress:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many progress refreshes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'refresh-progress' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_ENROUTE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
      attendances: true,
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot refresh progress while the journey is ${journey.state}.`,
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canDriverSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  const refreshedAt = new Date();
  let signalKey: string | null = null;
  let data: Record<string, Date> | null = null;

  if (journey.driverMarkedCompleteAt) {
    res.status(409).json({
      error: 'Completed journeys do not refresh a progress mark this way.',
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    if (!canDriverSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh this progress mark.',
      });
      return;
    }
    signalKey = 'driverArrivedAtWorksiteAt';
    data = { driverArrivedAtWorksiteAt: refreshedAt };
  } else if (journey.driverUnderwayToWorksiteAt) {
    if (!canDriverSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh this progress mark.',
      });
      return;
    }
    signalKey = 'driverUnderwayToWorksiteAt';
    data = { driverUnderwayToWorksiteAt: refreshedAt };
  } else if (journey.driverLastCallAt) {
    if (!canDriverSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh this progress mark.',
      });
      return;
    }
    signalKey = 'driverLastCallAt';
    data = { driverLastCallAt: refreshedAt };
  } else if (journey.driverLookingAtPickupAt) {
    if (!canDriverSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh this progress mark.',
      });
      return;
    }
    signalKey = 'driverLookingAtPickupAt';
    data = { driverLookingAtPickupAt: refreshedAt };
  } else if (journey.driverReadyToBoardAt) {
    if (!canDriverSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh this progress mark.',
      });
      return;
    }
    signalKey = 'driverReadyToBoardAt';
    data = { driverReadyToBoardAt: refreshedAt };
  } else if (journey.driverArrivedAtPickupAt) {
    if (!canDriverSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh this progress mark.',
      });
      return;
    }
    signalKey = 'driverArrivedAtPickupAt';
    data = { driverArrivedAtPickupAt: refreshedAt };
  } else if (journey.driverDepartedForPickupAt) {
    if (!canDriverSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh this progress mark.',
      });
      return;
    }
    signalKey = 'driverDepartedForPickupAt';
    data = { driverDepartedForPickupAt: refreshedAt };
  } else {
    const ownAttendance = journey.attendances.find(
      (row) => row.profileId === profile.id && row.passengerArrivedAtWorksiteAt,
    );
    if (ownAttendance?.passengerArrivedAtWorksiteAt) {
      if (!membership || membership.paused) {
        res.status(403).json({
          error: 'Only an active Circle member can refresh their worksite arrival mark.',
        });
        return;
      }
      await prisma.attendance.update({
        where: { id: ownAttendance.id },
        data: { passengerArrivedAtWorksiteAt: refreshedAt },
      });
      await recordEvent({
        type: 'journey_progress_signal_refreshed',
        actorUserId: req.userId,
        subjectType: 'journey',
        subjectId: id,
        payload: {
          signalKey: 'passengerArrivedAtWorksiteAt',
          refreshedAt: refreshedAt.toISOString(),
        },
      });
      res.json({
        refreshed: true,
        signalKey: 'passengerArrivedAtWorksiteAt',
        refreshedAt: refreshedAt.toISOString(),
      });
      return;
    }
    res.status(409).json({
      error: 'No active progress mark is available to refresh.',
    });
    return;
  }

  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: data!,
  });
  await recordEvent({
    type: 'journey_progress_signal_refreshed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      signalKey,
      refreshedAt: refreshedAt.toISOString(),
    },
  });
  res.json({
    refreshed: true,
    signalKey,
    refreshedAt: refreshedAt.toISOString(),
    driverDepartedForPickupAt: updated.driverDepartedForPickupAt,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    driverLookingAtPickupAt: updated.driverLookingAtPickupAt,
    driverLastCallAt: updated.driverLastCallAt,
    driverReadyToBoardAt: updated.driverReadyToBoardAt,
    driverUnderwayToWorksiteAt: updated.driverUnderwayToWorksiteAt,
    driverArrivedAtWorksiteAt: updated.driverArrivedAtWorksiteAt,
  });
});

/**
 * One-tap reconfirm of a passenger readiness mark.
 * Optional signalKey targets a specific row; otherwise refreshes the most advanced mark.
 * Re-stamps walking / waiting / spotted / boarded without inventing live GPS.
 */
router.post('/:id/refresh-readiness-signal', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const parsed = refreshReadinessBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid readiness refresh request.',
    });
    return;
  }
  const rate = checkRateLimit(`refresh-readiness:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many readiness refreshes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'refresh-readiness' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_WALKING_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot refresh readiness while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt || journey.driverMarkedCompleteAt) {
    res.status(409).json({
      error: 'Cannot refresh readiness after arrival at worksite or completion.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({
      error: 'Only an active Circle member can refresh their readiness mark.',
    });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing) {
    res.status(409).json({
      error: 'No active readiness mark is available to refresh.',
    });
    return;
  }
  const refreshedAt = new Date();
  let signalKey: string | null = null;
  let data: Record<string, Date> | null = null;
  const requestedKey = parsed.data.signalKey ?? null;
  if (requestedKey === 'boardedAt') {
    if (!existing.boardedAt) {
      res.status(409).json({ error: 'No boarded mark is available to refresh.' });
      return;
    }
    signalKey = 'boardedAt';
    data = { boardedAt: refreshedAt };
  } else if (requestedKey === 'spottedVehicleAt') {
    if (!existing.spottedVehicleAt) {
      res.status(409).json({ error: 'No spotted-vehicle mark is available to refresh.' });
      return;
    }
    signalKey = 'spottedVehicleAt';
    data = { spottedVehicleAt: refreshedAt };
  } else if (requestedKey === 'waitingAtPickupAt') {
    if (!existing.waitingAtPickupAt) {
      res.status(409).json({ error: 'No waiting-at-pickup mark is available to refresh.' });
      return;
    }
    if (existing.boardedAt) {
      res.status(409).json({
        error: 'Cannot refresh waiting-at-pickup after boarding.',
      });
      return;
    }
    signalKey = 'waitingAtPickupAt';
    data = { waitingAtPickupAt: refreshedAt };
  } else if (requestedKey === 'walkingToPickupAt') {
    if (!existing.walkingToPickupAt) {
      res.status(409).json({ error: 'No on-the-way-to-pickup mark is available to refresh.' });
      return;
    }
    if (existing.waitingAtPickupAt || existing.boardedAt) {
      res.status(409).json({
        error: 'Cannot refresh on-the-way-to-pickup after waiting or boarding.',
      });
      return;
    }
    signalKey = 'walkingToPickupAt';
    data = { walkingToPickupAt: refreshedAt };
  } else if (existing.boardedAt) {
    signalKey = 'boardedAt';
    data = { boardedAt: refreshedAt };
  } else if (existing.spottedVehicleAt) {
    signalKey = 'spottedVehicleAt';
    data = { spottedVehicleAt: refreshedAt };
  } else if (existing.waitingAtPickupAt) {
    signalKey = 'waitingAtPickupAt';
    data = { waitingAtPickupAt: refreshedAt };
  } else if (existing.walkingToPickupAt) {
    signalKey = 'walkingToPickupAt';
    data = { walkingToPickupAt: refreshedAt };
  } else {
    res.status(409).json({
      error: 'No active readiness mark is available to refresh.',
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { id: existing.id },
    data: data!,
  });
  await recordEvent({
    type: 'journey_readiness_signal_refreshed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      signalKey,
      refreshedAt: refreshedAt.toISOString(),
    },
  });
  res.json({
    refreshed: true,
    signalKey,
    refreshedAt: refreshedAt.toISOString(),
    walkingToPickupAt: attendance.walkingToPickupAt,
    waitingAtPickupAt: attendance.waitingAtPickupAt,
    spottedVehicleAt: attendance.spottedVehicleAt,
    boardedAt: attendance.boardedAt,
  });
});

/**
 * Manual driver signal: running late by a preset number of minutes.
 * Not live traffic ETA; colleagues still see Circle timetable times on the trip card.
 */
router.post('/:id/driver-delayed', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const parsed = driverDelayBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid delay minutes.' });
    return;
  }
  const rate = checkRateLimit(`driver-delayed:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many running-late signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'driver-delayed' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_DELAYED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark running late while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark running late after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark running late.',
    });
    return;
  }
  const minutes = parsed.data.minutes;
  if (journey.driverDelayedAt && journey.driverDelayMinutes === minutes) {
    const existingLeg =
      journey.driverUnderwayToWorksiteAt && !journey.driverArrivedAtWorksiteAt
        ? 'worksite' as const
        : 'pickup' as const;
    res.json({
      delayed: true,
      alreadyMarked: true,
      driverDelayedAt: journey.driverDelayedAt,
      driverDelayMinutes: journey.driverDelayMinutes,
      driverDelayLeg: existingLeg,
      driverDelayLabel: composeDriverDelayLabel(journey.driverDelayMinutes, {
        leg: existingLeg,
      }),
    });
    return;
  }
  const delayedAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverDelayedAt: delayedAt,
      driverDelayMinutes: minutes,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_driver_delayed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      driverProfileId: profile.id,
      driverDelayedAt: delayedAt.toISOString(),
      driverDelayMinutes: minutes,
    },
  });
  const delayLeg =
    journey.driverUnderwayToWorksiteAt && !journey.driverArrivedAtWorksiteAt
      ? 'worksite' as const
      : 'pickup' as const;
  const delayLabel =
    composeDriverDelayLabel(minutes, { leg: delayLeg })
    ?? (delayLeg === 'worksite'
      ? `About ${minutes} minutes late to worksite`
      : `Running about ${minutes} minutes late`);
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: delayLeg === 'worksite' ? 'Driver late to worksite' : 'Driver running late',
      body: `${profile.firstName} marked ${delayLabel.toLowerCase()}. Planned Circle times are unchanged; this is not live traffic ETA.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    delayed: true,
    alreadyMarked: false,
    driverDelayedAt: updated.driverDelayedAt,
    driverDelayMinutes: updated.driverDelayMinutes,
    driverDelayLeg: delayLeg,
    driverDelayLabel: delayLabel,
  });
});

/**
 * Clear a manual running-late estimate once the driver is back on the Circle plan.
 */
router.post('/:id/clear-driver-delay', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`driver-delayed:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many running-late signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'driver-delayed' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_DELAYED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear a running-late estimate after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear a running-late estimate.',
    });
    return;
  }
  if (!journey.driverDelayedAt && journey.driverDelayMinutes == null) {
    res.json({
      delayed: false,
      alreadyCleared: true,
      driverDelayedAt: null,
      driverDelayMinutes: null,
      driverDelayLabel: null,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverDelayedAt: null,
      driverDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_driver_delay_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      driverProfileId: profile.id,
      previousDelayMinutes: journey.driverDelayMinutes,
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Driver delay cleared',
      body: `${profile.firstName} cleared the running-late estimate. Planned Circle times still apply; this is not live traffic ETA.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    delayed: false,
    alreadyCleared: false,
    driverDelayedAt: updated.driverDelayedAt,
    driverDelayMinutes: updated.driverDelayMinutes,
    driverDelayLabel: null,
  });
});

/**
 * Manual passenger/member signal: running late to the agreed public pickup.
 * Not live traffic ETA; colleagues still see Circle timetable times on the trip card.
 */
router.post('/:id/passenger-delayed', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const parsed = passengerDelayBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid delay minutes.' });
    return;
  }
  const rate = checkRateLimit(`passenger-delayed:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many late-to-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-delayed' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_DELAYED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'This Circle has not set an agreed pickup point yet.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark late to pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark late to pickup after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can mark late to pickup.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.walkingToPickupAt || existing?.waitingAtPickupAt || existing?.boardedAt) {
    res.status(409).json({
      error: 'Cannot mark late to pickup after heading to pickup, waiting, or boarding.',
    });
    return;
  }
  const minutes = parsed.data.minutes;
  if (existing?.passengerDelayedAt && existing.passengerDelayMinutes === minutes) {
    res.json({
      delayed: true,
      alreadyMarked: true,
      passengerDelayedAt: existing.passengerDelayedAt,
      passengerDelayMinutes: existing.passengerDelayMinutes,
      passengerDelayLabel: composePassengerDelayLabel(existing.passengerDelayMinutes),
    });
    return;
  }
  const delayedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.unsure,
      meetingPointAcknowledgedAt: delayedAt,
      passengerDelayedAt: delayedAt,
      passengerDelayMinutes: minutes,
    },
    update: {
      passengerDelayedAt: delayedAt,
      passengerDelayMinutes: minutes,
      meetingPointAcknowledgedAt: existing?.meetingPointAcknowledgedAt ?? delayedAt,
    },
  });
  await recordEvent({
    type: 'journey_passenger_delayed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      passengerDelayedAt: delayedAt.toISOString(),
      passengerDelayMinutes: minutes,
      meetingPointLabel: journey.circle.meetingPointLabel,
    },
  });
  const delayLabel =
    composePassengerDelayLabel(minutes) ?? `Running about ${minutes} minutes late to pickup`;
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague late to pickup',
      body: `${profile.firstName} marked ${delayLabel.toLowerCase()}. Planned Circle times are unchanged; this is not live traffic ETA.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    delayed: true,
    alreadyMarked: false,
    passengerDelayedAt: attendance.passengerDelayedAt,
    passengerDelayMinutes: attendance.passengerDelayMinutes,
    passengerDelayLabel: delayLabel,
  });
});

/**
 * Clear a passenger late-to-pickup estimate once they are back on the Circle plan.
 */
router.post('/:id/clear-passenger-delay', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-delayed:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many late-to-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-delayed' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_DELAYED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear a late-to-pickup estimate after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear a late-to-pickup estimate.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.passengerDelayedAt && existing?.passengerDelayMinutes == null) {
    res.json({
      delayed: false,
      alreadyCleared: true,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
      passengerDelayLabel: null,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_delay_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      previousDelayMinutes: existing?.passengerDelayMinutes ?? null,
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague delay cleared',
      body: `${profile.firstName} cleared their late-to-pickup estimate. Planned Circle times still apply; this is not live traffic ETA.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    delayed: false,
    alreadyCleared: false,
    passengerDelayedAt: attendance.passengerDelayedAt,
    passengerDelayMinutes: attendance.passengerDelayMinutes,
    passengerDelayLabel: null,
  });
});

/**
 * One-tap reconfirm of a driver or passenger delay estimate.
 * Re-stamps the delay timestamp without changing the minute band or inventing live GPS.
 */
router.post('/:id/refresh-delay-signal', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const parsed = refreshDelayBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid delay refresh request.',
    });
    return;
  }
  const rate = checkRateLimit(`refresh-delay:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many delay refreshes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'refresh-delay' },
    );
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
    res.status(403).json({
      error: parsed.data.role === 'driver'
        ? WORKPLACE_VERIFICATION_REQUIRED_FOR_DELAYED_MESSAGE
        : WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_DELAYED_MESSAGE,
    });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot refresh a delay estimate while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt || journey.driverMarkedCompleteAt) {
    res.status(409).json({
      error: 'Cannot refresh a delay estimate after arrival at worksite or completion.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({
      error: 'Only an active Circle member can refresh a delay estimate.',
    });
    return;
  }
  const refreshedAt = new Date();
  if (parsed.data.role === 'driver') {
    const leadMembership = journey.circle.memberships.find(
      (member) =>
        member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
    );
    const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
    const canSignal =
      assignedDriverId === profile.id
      || membership.role === MembershipRole.organiser
      || membership.role === MembershipRole.driver
      || membership.role === MembershipRole.backupDriver;
    if (!canSignal) {
      res.status(403).json({
        error: 'Only the journey driver or Circle organiser can refresh a running-late estimate.',
      });
      return;
    }
    if (
      !journey.driverDelayedAt
      || journey.driverDelayMinutes == null
      || isPastWorkingDay(journey.driverDelayedAt, refreshedAt)
    ) {
      res.status(409).json({
        error: 'No running-late estimate is available to refresh.',
      });
      return;
    }
    const updated = await prisma.journeyOccurrence.update({
      where: { id },
      data: { driverDelayedAt: refreshedAt },
    });
    await recordEvent({
      type: 'journey_delay_signal_refreshed',
      actorUserId: req.userId,
      subjectType: 'journey',
      subjectId: id,
      payload: {
        role: 'driver',
        delayMinutes: updated.driverDelayMinutes,
        refreshedAt: refreshedAt.toISOString(),
      },
    });
    res.json({
      refreshed: true,
      role: 'driver',
      refreshedAt: refreshedAt.toISOString(),
      driverDelayedAt: updated.driverDelayedAt,
      driverDelayMinutes: updated.driverDelayMinutes,
      driverDelayLabel: composeDriverDelayLabel(updated.driverDelayMinutes, {
        leg: journey.driverUnderwayToWorksiteAt ? 'worksite' : 'pickup',
      }),
    });
    return;
  }

  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (
    !existing?.passengerDelayedAt
    || existing.passengerDelayMinutes == null
    || isPastWorkingDay(existing.passengerDelayedAt, refreshedAt)
  ) {
    res.status(409).json({
      error: 'No late-to-pickup estimate is available to refresh.',
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { id: existing.id },
    data: { passengerDelayedAt: refreshedAt },
  });
  await recordEvent({
    type: 'journey_delay_signal_refreshed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      role: 'passenger',
      attendanceId: attendance.id,
      delayMinutes: attendance.passengerDelayMinutes,
      refreshedAt: refreshedAt.toISOString(),
    },
  });
  res.json({
    refreshed: true,
    role: 'passenger',
    refreshedAt: refreshedAt.toISOString(),
    passengerDelayedAt: attendance.passengerDelayedAt,
    passengerDelayMinutes: attendance.passengerDelayMinutes,
    passengerDelayLabel: composePassengerDelayLabel(attendance.passengerDelayMinutes),
  });
});

/**
 * Manual passenger/member signal: cannot make this pickup today.
 * Sets attendance to notTravelling and clears in-progress pickup readiness signals.
 */
router.post('/:id/skip-today', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-skip:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many skip signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-skip' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_SKIP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot skip this pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot skip this pickup after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can skip this pickup.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.boardedAt) {
    res.status(409).json({
      error: 'Cannot skip this pickup after boarding.',
    });
    return;
  }
  if (existing?.status === AttendanceStatus.notTravelling) {
    res.json({
      skipped: true,
      alreadySkipped: true,
      status: existing.status,
      skippedAt: existing.skippedAt?.toISOString() ?? null,
    });
    return;
  }
  if (existing) {
    try {
      assertAttendanceTransition(existing.status, AttendanceStatus.notTravelling);
    } catch {
      res.status(409).json({
        error: `Cannot move attendance from ${existing.status} to notTravelling.`,
      });
      return;
    }
  }
  const skippedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.notTravelling,
      skippedAt,
    },
    update: {
      status: AttendanceStatus.notTravelling,
      skippedAt,
      walkingToPickupAt: null,
      waitingAtPickupAt: null,
      passengerDelayedAt: null,
      passengerDelayMinutes: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_skipped',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      previousStatus: existing?.status ?? null,
      skippedAt: skippedAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague cannot make this pickup',
      body: `${profile.firstName} cannot make today's agreed pickup. Seat plans may need a quick adjust.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    skipped: true,
    alreadySkipped: false,
    status: attendance.status,
    skippedAt: attendance.skippedAt?.toISOString() ?? skippedAt.toISOString(),
  });
});

/**
 * Manual passenger/member signal: undo cannot-make-this-pickup for today.
 * Restores attendance to travelling so the colleague can rejoin pickup signals.
 */
/**
 * One-tap reconfirm of a skip-today mark.
 * Re-stamps skippedAt without inventing live GPS or changing attendance status.
 */
router.post('/:id/refresh-skip-signal', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`refresh-skip:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many skip refreshes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'refresh-skip' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_SKIP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot refresh a skip while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt || journey.driverMarkedCompleteAt) {
    res.status(409).json({
      error: 'Cannot refresh a skip after arrival at worksite or completion.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({
      error: 'Only an active Circle member can refresh their skip mark.',
    });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  const refreshedAt = new Date();
  if (
    !existing
    || existing.status !== AttendanceStatus.notTravelling
    || !existing.skippedAt
    || isPastWorkingDay(existing.skippedAt, refreshedAt)
  ) {
    res.status(409).json({
      error: 'No skip mark is available to refresh.',
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { id: existing.id },
    data: { skippedAt: refreshedAt },
  });
  await recordEvent({
    type: 'journey_skip_signal_refreshed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      refreshedAt: refreshedAt.toISOString(),
    },
  });
  res.json({
    refreshed: true,
    skipped: true,
    refreshedAt: refreshedAt.toISOString(),
    skippedAt: attendance.skippedAt,
    status: attendance.status,
  });
});

router.post('/:id/clear-skip-today', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-skip:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many skip signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-skip' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_PASSENGER_SKIP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot clear a skip while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear a skip after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear a skip.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing || existing.status !== AttendanceStatus.notTravelling) {
    res.json({
      skipped: false,
      alreadyCleared: true,
      status: existing?.status ?? null,
    });
    return;
  }
  try {
    assertAttendanceTransition(existing.status, AttendanceStatus.travelling);
  } catch {
    res.status(409).json({
      error: `Cannot move attendance from ${existing.status} to travelling.`,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      status: AttendanceStatus.travelling,
      skippedAt: null,
    },
  });
  await recordEvent({
    type: 'journey_passenger_skip_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      meetingPointLabel: journey.circle.meetingPointLabel,
      status: attendance.status,
      previousSkippedAt: existing.skippedAt?.toISOString() ?? null,
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague can make this pickup again',
      body: `${profile.firstName} cleared their cannot-make-this-pickup signal and is travelling again.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    skipped: false,
    alreadyCleared: false,
    status: attendance.status,
  });
});

/**
 * Manual driver signal: arrived at the agreed public pickup.
 * If heading-to-pickup was skipped, it is set at the same time.
 */
router.post('/:id/arrive-at-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`driver-arrived:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many arrived-at-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'driver-arrived' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_ARRIVED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'Set an agreed pickup point before marking arrival at pickup.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark arrival at pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark arrival at pickup.',
    });
    return;
  }
  if (journey.driverArrivedAtPickupAt) {
    res.json({
      arrived: true,
      alreadyMarked: true,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const arrivedAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverArrivedAtPickupAt: arrivedAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt ?? arrivedAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_driver_arrived_pickup',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      driverArrivedAtPickupAt: arrivedAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Driver at pickup',
      body: `${profile.firstName} has arrived at ${journey.circle.meetingPointLabel}. Worksite arrival is still the Circle timetable, not live traffic ETA.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    arrived: true,
    alreadyMarked: false,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    driverDepartedForPickupAt: updated.driverDepartedForPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous arrived-at-pickup signal before looking, last call or departure.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-arrive-at-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`driver-arrived:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many arrived-at-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'driver-arrived' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_ARRIVED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.driverLookingAtPickupAt
    || journey.driverLastCallAt
    || journey.driverReadyToBoardAt
    || journey.driverUnderwayToWorksiteAt
    || journey.driverArrivedAtWorksiteAt
  ) {
    res.status(409).json({
      error: 'Cannot clear arrived at pickup after a later trip stage has been marked.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear arrival at pickup.',
    });
    return;
  }
  if (!journey.driverArrivedAtPickupAt) {
    res.json({
      arrived: false,
      alreadyCleared: true,
      driverArrivedAtPickupAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverArrivedAtPickupAt: null,
    },
  });
  await recordEvent({
    type: 'journey_driver_arrived_pickup_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      previousDriverArrivedAtPickupAt: journey.driverArrivedAtPickupAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Arrived at pickup cleared',
      body: `${profile.firstName} cleared the arrived-at-pickup signal. Planned Circle times still apply; this is not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    arrived: false,
    alreadyCleared: false,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Manual driver signal: looking for a passenger at the agreed public pickup.
 * Backfills arrival/en-route timestamps if earlier steps were skipped. Not live GPS.
 */
router.post('/:id/looking-at-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`looking-pickup:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many looking-at-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'looking-pickup' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_LOOKING_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
      attendances: true,
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'Set an agreed pickup point before marking that you are looking for a passenger.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark looking at pickup while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverUnderwayToWorksiteAt || journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark looking at pickup after the commute has left for worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark looking at pickup.',
    });
    return;
  }
  if (journey.driverLookingAtPickupAt) {
    res.json({
      looking: true,
      alreadyMarked: true,
      driverLookingAtPickupAt: journey.driverLookingAtPickupAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const lookingAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverLookingAtPickupAt: lookingAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt ?? lookingAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt ?? lookingAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_driver_looking_pickup',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      driverLookingAtPickupAt: lookingAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const attendance = journey.attendances.find((row) => row.profileId === member.profileId);
    if (attendance?.status === AttendanceStatus.notTravelling) continue;
    if (attendance?.boardedAt) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Driver looking for you',
      body: `${profile.firstName} is looking for you at ${journey.circle.meetingPointLabel}. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    looking: true,
    alreadyMarked: false,
    driverLookingAtPickupAt: updated.driverLookingAtPickupAt,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous looking-for-passenger nudge at pickup.
 * Blocked while last call is active; clear last call first in that case.
 */
router.post('/:id/clear-looking-at-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`looking-pickup:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many looking-at-pickup signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'looking-pickup' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_LOOKING_PICKUP_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverUnderwayToWorksiteAt || journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear looking at pickup after the commute has left for worksite.',
    });
    return;
  }
  if (journey.driverLastCallAt) {
    res.status(409).json({
      error: 'Clear last call before clearing the looking-for-passenger signal.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear looking at pickup.',
    });
    return;
  }
  if (!journey.driverLookingAtPickupAt) {
    res.json({
      looking: false,
      alreadyCleared: true,
      driverLookingAtPickupAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverLookingAtPickupAt: null,
    },
  });
  await recordEvent({
    type: 'journey_driver_looking_pickup_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      previousDriverLookingAtPickupAt: journey.driverLookingAtPickupAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Looking signal cleared',
      body: `${profile.firstName} cleared the looking-for-passenger signal at pickup. Planned Circle times still apply; this is not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    looking: false,
    alreadyCleared: false,
    driverLookingAtPickupAt: updated.driverLookingAtPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Manual driver signal: last call at the agreed public pickup before leaving.
 * Backfills looking/arrival/en-route timestamps if earlier steps were skipped.
 */
/**
 * Manual driver signal: ready for boarding at the agreed public pickup.
 * Not live GPS; passengers know the vehicle is open without continuous location sharing.
 */
router.post('/:id/ready-to-board', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`ready-board:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many ready-to-board signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'ready-board' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_READY_BOARD_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
      attendances: true,
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'Set an agreed pickup point before marking ready for boarding.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark ready for boarding while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverUnderwayToWorksiteAt || journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot mark ready for boarding after the commute has left for worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark ready for boarding.',
    });
    return;
  }
  if (journey.driverReadyToBoardAt) {
    res.json({
      readyToBoard: true,
      alreadyMarked: true,
      driverReadyToBoardAt: journey.driverReadyToBoardAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const readyAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverReadyToBoardAt: readyAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt ?? readyAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt ?? readyAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_driver_ready_to_board',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      driverReadyToBoardAt: readyAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const attendance = journey.attendances.find((row) => row.profileId === member.profileId);
    if (attendance?.status === AttendanceStatus.notTravelling) continue;
    if (attendance?.boardedAt) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Ready for boarding',
      body: `${profile.firstName} is ready for boarding at ${journey.circle.meetingPointLabel}. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    readyToBoard: true,
    alreadyMarked: false,
    driverReadyToBoardAt: updated.driverReadyToBoardAt,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous ready-for-boarding signal at pickup once the driver no longer needs it.
 * Arrived/looking/last-call timestamps stay; this only clears the ready-to-board flag.
 */
router.post('/:id/clear-ready-to-board', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`ready-board:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many ready-to-board signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'ready-board' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_READY_BOARD_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverUnderwayToWorksiteAt || journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear ready for boarding after the commute has left for worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear ready for boarding.',
    });
    return;
  }
  if (!journey.driverReadyToBoardAt) {
    res.json({
      readyToBoard: false,
      alreadyCleared: true,
      driverReadyToBoardAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverReadyToBoardAt: null,
    },
  });
  await recordEvent({
    type: 'journey_driver_ready_to_board_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      previousDriverReadyToBoardAt: journey.driverReadyToBoardAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Ready for boarding cleared',
      body: `${profile.firstName} cleared the ready-for-boarding signal at pickup. Planned Circle times still apply; this is not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    readyToBoard: false,
    alreadyCleared: false,
    driverReadyToBoardAt: updated.driverReadyToBoardAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

router.post('/:id/last-call-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`last-call:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many last-call signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'last-call' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_LAST_CALL_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
      attendances: true,
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'Set an agreed pickup point before sending last call.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot send last call while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverUnderwayToWorksiteAt || journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot send last call after the commute has left for worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can send last call at pickup.',
    });
    return;
  }
  if (journey.driverLastCallAt) {
    res.json({
      lastCall: true,
      alreadyMarked: true,
      driverLastCallAt: journey.driverLastCallAt,
      driverLookingAtPickupAt: journey.driverLookingAtPickupAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const lastCallAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverLastCallAt: lastCallAt,
      driverLookingAtPickupAt: journey.driverLookingAtPickupAt ?? lastCallAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt ?? lastCallAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt ?? lastCallAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_driver_last_call',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      driverLastCallAt: lastCallAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const attendance = journey.attendances.find((row) => row.profileId === member.profileId);
    if (attendance?.status === AttendanceStatus.notTravelling) continue;
    if (attendance?.boardedAt) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Last call at pickup',
      body: `${profile.firstName} has given last call at ${journey.circle.meetingPointLabel}. Board now if you are travelling. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    lastCall: true,
    alreadyMarked: false,
    driverLastCallAt: updated.driverLastCallAt,
    driverLookingAtPickupAt: updated.driverLookingAtPickupAt,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Clear a previous last-call nudge at pickup once the driver no longer needs it.
 * Looking/arrived timestamps stay; this only clears the last-call flag.
 */
router.post('/:id/clear-last-call-pickup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`last-call:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many last-call signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'last-call' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_LAST_CALL_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverUnderwayToWorksiteAt || journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear last call after the commute has left for worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear last call at pickup.',
    });
    return;
  }
  if (!journey.driverLastCallAt) {
    res.json({
      lastCall: false,
      alreadyCleared: true,
      driverLastCallAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverLastCallAt: null,
    },
  });
  await recordEvent({
    type: 'journey_driver_last_call_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      driverProfileId: profile.id,
      previousDriverLastCallAt: journey.driverLastCallAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Last call cleared',
      body: `${profile.firstName} cleared the last-call nudge at pickup. Planned Circle times still apply; this is not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    lastCall: false,
    alreadyCleared: false,
    driverLastCallAt: updated.driverLastCallAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
  });
});

/**
 * Manual driver signal: shared commute underway toward worksite after pickup.
 * Backfills pickup arrival/en-route timestamps if earlier steps were skipped.
 */
router.post('/:id/underway-to-worksite', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`journey-underway:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many underway-to-worksite signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'journey-underway' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_UNDERWAY_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'Set an agreed pickup point before marking the commute underway.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark underway while the journey is ${journey.state}.`,
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark the commute underway.',
    });
    return;
  }
  if (journey.driverUnderwayToWorksiteAt) {
    res.json({
      underway: true,
      alreadyMarked: true,
      driverUnderwayToWorksiteAt: journey.driverUnderwayToWorksiteAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
    });
    return;
  }
  const underwayAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverUnderwayToWorksiteAt: underwayAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt ?? underwayAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt ?? underwayAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_underway_to_worksite',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
      driverProfileId: profile.id,
      driverUnderwayToWorksiteAt: underwayAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Commute underway',
      body: `${profile.firstName} has left ${journey.circle.meetingPointLabel} for ${journey.circle.worksite.name}. Planned arrival is still the Circle timetable, not live traffic ETA.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    underway: true,
    alreadyMarked: false,
    driverUnderwayToWorksiteAt: updated.driverUnderwayToWorksiteAt,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    driverDepartedForPickupAt: updated.driverDepartedForPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
    worksiteName: journey.circle.worksite.name,
  });
});

/**
 * Clear a previous underway-to-worksite signal before worksite arrival.
 * Manual only; not live GPS.
 */
router.post('/:id/clear-underway-to-worksite', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`journey-underway:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many underway-to-worksite signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'journey-underway' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_UNDERWAY_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear underway after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear commute underway.',
    });
    return;
  }
  if (!journey.driverUnderwayToWorksiteAt) {
    res.json({
      underway: false,
      alreadyCleared: true,
      driverUnderwayToWorksiteAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverUnderwayToWorksiteAt: null,
    },
  });
  await recordEvent({
    type: 'journey_underway_to_worksite_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
      driverProfileId: profile.id,
      previousDriverUnderwayToWorksiteAt: journey.driverUnderwayToWorksiteAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Commute underway cleared',
      body: `${profile.firstName} cleared the commute-underway signal. Planned Circle times still apply; this is not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    underway: false,
    alreadyCleared: false,
    driverUnderwayToWorksiteAt: updated.driverUnderwayToWorksiteAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
    worksiteName: journey.circle.worksite.name,
  });
});

/**
 * Manual driver signal: arrived at worksite after the shared commute.
 * Backfills earlier pickup/underway timestamps if previous steps were skipped.
 */
router.post('/:id/arrive-at-worksite', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`arrived-worksite:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many arrived-at-worksite signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'arrived-worksite' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_WORKSITE_ARRIVED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.circle.meetingPointLabel) {
    res.status(409).json({
      error: 'Set an agreed pickup point before marking arrival at worksite.',
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark arrival at worksite while the journey is ${journey.state}.`,
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark arrival at worksite.',
    });
    return;
  }
  if (journey.driverArrivedAtWorksiteAt) {
    res.json({
      arrivedAtWorksite: true,
      alreadyMarked: true,
      driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
      driverUnderwayToWorksiteAt: journey.driverUnderwayToWorksiteAt,
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
    });
    return;
  }
  const arrivedWorksiteAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverArrivedAtWorksiteAt: arrivedWorksiteAt,
      driverUnderwayToWorksiteAt: journey.driverUnderwayToWorksiteAt ?? arrivedWorksiteAt,
      driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt ?? arrivedWorksiteAt,
      driverDepartedForPickupAt: journey.driverDepartedForPickupAt ?? arrivedWorksiteAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  await recordEvent({
    type: 'journey_arrived_at_worksite',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
      driverProfileId: profile.id,
      driverArrivedAtWorksiteAt: arrivedWorksiteAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Arrived at worksite',
      body: `${profile.firstName} has marked arrival at ${journey.circle.worksite.name}. Share brief commute feedback when ready. This is a manual signal, not live GPS confirmation.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({
    arrivedAtWorksite: true,
    alreadyMarked: false,
    driverArrivedAtWorksiteAt: updated.driverArrivedAtWorksiteAt,
    driverUnderwayToWorksiteAt: updated.driverUnderwayToWorksiteAt,
    driverArrivedAtPickupAt: updated.driverArrivedAtPickupAt,
    driverDepartedForPickupAt: updated.driverDepartedForPickupAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
    worksiteName: journey.circle.worksite.name,
  });
});

/**
 * Mark the commute complete after worksite arrival.
 * Manual only; not live GPS. Moves the journey to completed so it leaves the next-journey board.
 */
router.post('/:id/complete', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`journey-complete:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey-complete signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'journey-complete' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_COMPLETE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (journey.state === JourneyState.completed) {
    res.json({
      completed: true,
      alreadyMarked: true,
      state: journey.state,
      driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
    });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot mark this commute complete while the journey is ${journey.state}.`,
    });
    return;
  }
  if (!journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Mark arrived at worksite before marking this commute complete.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can mark this commute complete.',
    });
    return;
  }
  let fromState = journey.state;
  if (
    fromState === JourneyState.scheduled
    || fromState === JourneyState.awaitingConfirmation
  ) {
    assertTransition(fromState, JourneyState.confirmed);
    fromState = JourneyState.confirmed;
  }
  assertTransition(fromState, JourneyState.completed);
  const completedAt = new Date();
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      state: JourneyState.completed,
      driverMarkedCompleteAt: completedAt,
      driverId: journey.driverId ?? profile.id,
    },
  });
  // Journey-only location shares end when the commute is complete.
  await prisma.attendance.updateMany({
    where: { journeyId: id, locationSharingEnabled: true },
    data: {
      locationSharingEnabled: false,
      approxSharedLatitude: null,
      approxSharedLongitude: null,
      locationSharedAt: null,
    },
  });
  await recordEvent({
    type: 'journey_completed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      worksiteName: journey.circle.worksite.name,
      driverProfileId: profile.id,
      completedAt: completedAt.toISOString(),
      previousState: journey.state,
    },
  });
  const thanksAttendances = await prisma.attendance.findMany({
    where: { journeyId: id },
    select: { profileId: true, thankedDriverAt: true },
  });
  const thankedProfileIds = new Set(
    thanksAttendances
      .filter((row) => Boolean(row.thankedDriverAt))
      .map((row) => row.profileId),
  );
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const canThankRecipient =
      member.profileId !== assignedDriverId
      && !thankedProfileIds.has(member.profileId);
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Commute marked complete',
      body: canThankRecipient
        ? `${profile.firstName} has marked this commute complete. Thank the driver when ready if you have not already. This is a courtesy signal, not a tip or live GPS confirmation.`
        : `${profile.firstName} has marked this commute complete. This is a manual signal, not live GPS confirmation.`,
      priority: NotificationPriority.normal,
      contextRoute: completedTripContextRoute(id),
    });
  }
  res.json({
    completed: true,
    alreadyMarked: false,
    state: updated.state,
    driverArrivedAtWorksiteAt: updated.driverArrivedAtWorksiteAt,
    driverMarkedCompleteAt: updated.driverMarkedCompleteAt,
  });
});

/**
 * Clear a previous commute-complete mark and reopen the journey as confirmed.
 * Manual only; not live GPS. Does not delete any commute feedback already left.
 */
router.post('/:id/clear-complete', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`journey-complete:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey-complete signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'journey-complete' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_COMPLETE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: { include: { workplace: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear commute complete.',
    });
    return;
  }
  if (journey.state !== JourneyState.completed) {
    res.json({
      completed: false,
      alreadyCleared: true,
      state: journey.state,
      driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
    });
    return;
  }
  const archiveHours = normalizeCompletedJourneyArchiveWindowHours(
    journey.circle.worksite.workplace.completedJourneyArchiveWindowHours,
  );
  if (isCompletedJourneyPastArchiveWindow(
    journey.driverMarkedCompleteAt,
    archiveHours,
  )) {
    res.status(409).json({
      error: 'Completed journeys cannot be cleared after the workplace archive window.',
    });
    return;
  }
  assertTransition(JourneyState.completed, JourneyState.confirmed);
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      state: JourneyState.confirmed,
      driverMarkedCompleteAt: null,
      thanksReminderSentAt: null,
    },
  });
  await recordEvent({
    type: 'journey_completed_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      worksiteName: journey.circle.worksite.name,
      driverProfileId: profile.id,
      clearedAt: new Date().toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Commute complete cleared',
      body: `${profile.firstName} cleared the commute-complete mark. This is a manual signal, not live GPS confirmation.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    completed: false,
    alreadyCleared: false,
    state: updated.state,
    driverArrivedAtWorksiteAt: updated.driverArrivedAtWorksiteAt,
    driverMarkedCompleteAt: updated.driverMarkedCompleteAt,
  });
});

/**
 * Thank the driver after worksite arrival.
 * Manual courtesy signal only; not live GPS and not a tip or payment.
 */
router.post('/:id/thanks', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-thanks:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many thank-you signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-thanks' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_THANKS_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Thank the driver after arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can thank the driver.' });
    return;
  }
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  if (driverProfileId === profile.id) {
    res.status(409).json({ error: 'Drivers cannot thank themselves on this journey.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (existing?.thankedDriverAt) {
    const existingAttendances = await prisma.attendance.findMany({
      where: { journeyId: id },
      select: { profileId: true, status: true, thankedDriverAt: true },
    });
    const existingNudge = composeThanksCostShareNudge({
      thankedByMe: true,
      costShareAgreement: journey.circle.costShareAgreement,
      costShareAmountPence: journey.circle.costShareAmountPence,
    });
    res.json({
      thanked: true,
      alreadyMarked: true,
      thankedDriverAt: existing.thankedDriverAt,
      allEligibleThanked: areAllEligiblePassengersThanked({
        driverProfileId,
        memberships: journey.circle.memberships,
        attendances: existingAttendances,
        driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
      }),
      ...existingNudge,
    });
    return;
  }
  const thankedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.travelling,
      thankedDriverAt: thankedAt,
    },
    update: { thankedDriverAt: thankedAt },
  });
  await recordEvent({
    type: 'journey_passenger_thanked',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      thankedDriverAt: thankedAt.toISOString(),
      driverProfileId,
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient || member.profileId === profile.id) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague said thanks',
      body: `${profile.firstName} thanked you for this commute. This is a courtesy signal, not a tip or payment.`,
      priority: NotificationPriority.normal,
    });
  }
  const thanksAttendances = await prisma.attendance.findMany({
    where: { journeyId: id },
    select: { profileId: true, status: true, thankedDriverAt: true },
  });
  const allEligibleThanked = areAllEligiblePassengersThanked({
    driverProfileId,
    memberships: journey.circle.memberships,
    attendances: thanksAttendances,
    driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
  });
  if (allEligibleThanked) {
    await recordEvent({
      type: 'journey_all_eligible_thanked',
      actorUserId: req.userId,
      subjectType: 'journey',
      subjectId: id,
      payload: {
        attendanceId: attendance.id,
        thankedDriverAt: thankedAt.toISOString(),
        driverProfileId,
      },
    });
    for (const member of journey.circle.memberships) {
      if (member.profileId === profile.id || member.paused) continue;
      const isDriverRecipient =
        member.profileId === driverProfileId
        || member.role === MembershipRole.organiser
        || member.role === MembershipRole.driver
        || member.role === MembershipRole.backupDriver;
      if (!isDriverRecipient) continue;
      await notifyUser({
        userId: member.profile.userId,
        type: NotificationType.system,
        title: 'All colleagues said thanks',
        body:
          'Every eligible colleague has thanked you for this commute. This is a courtesy signal, not a tip or payment.',
        priority: NotificationPriority.normal,
        contextRoute: completedTripContextRoute(id),
      });
    }
  }
  const autoComplete = await tryAutoCompleteSettledJourney(prisma, {
    journeyId: id,
    state: journey.state,
    driverId: journey.driverId,
    driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
    worksiteId: journey.circle.worksiteId,
    memberships: journey.circle.memberships,
    actorUserId: req.userId ?? null,
    actorProfileId: profile.id,
  });
  const costShareNudge = composeThanksCostShareNudge({
    thankedByMe: true,
    costShareAgreement: journey.circle.costShareAgreement,
    costShareAmountPence: journey.circle.costShareAmountPence,
  });
  res.json({
    thanked: true,
    alreadyMarked: false,
    thankedDriverAt: attendance.thankedDriverAt,
    allEligibleThanked: allEligibleThanked || autoComplete.allEligibleThanked,
    allPeerFeedbackSettled: autoComplete.allPeerFeedbackSettled,
    journeyAutoCompleted: autoComplete.autoCompleted,
    driverMarkedCompleteAt: autoComplete.completedAt,
    ...costShareNudge,
  });
});

/**
 * Clear a previous thank-you to the driver.
 * Manual only; not live GPS and not a tip or payment.
 */
router.post('/:id/clear-thanks', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`passenger-thanks:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many thank-you signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'passenger-thanks' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_THANKS_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear thank-you.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.thankedDriverAt) {
    res.json({
      thanked: false,
      alreadyCleared: true,
      thankedDriverAt: null,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: { thankedDriverAt: null },
  });
  await recordEvent({
    type: 'journey_passenger_thanked_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      previousThankedDriverAt: existing.thankedDriverAt.toISOString(),
    },
  });
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    const isDriverRecipient =
      member.profileId === driverProfileId
      || member.role === MembershipRole.organiser
      || member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver;
    if (!isDriverRecipient) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Thank-you cleared',
      body: `${profile.firstName} cleared their thank-you for this commute. This is a courtesy signal, not a tip or payment.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    thanked: false,
    alreadyCleared: false,
    thankedDriverAt: attendance.thankedDriverAt,
  });
});

/**
 * One-tap reconfirm of a thank-you mark.
 * Re-stamps thankedDriverAt without inventing live GPS or implying a tip.
 */
router.post('/:id/refresh-thanks-signal', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`refresh-thanks:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many thank-you refreshes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'refresh-thanks' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_THANKS_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.driverArrivedAtWorksiteAt && !journey.driverMarkedCompleteAt) {
    res.status(409).json({
      error: 'Cannot refresh thank-you before arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({
      error: 'Only an active Circle member can refresh their thank-you.',
    });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.thankedDriverAt) {
    res.status(409).json({
      error: 'No thank-you mark is available to refresh.',
    });
    return;
  }
  const refreshedAt = new Date();
  if (isPastWorkingDay(existing.thankedDriverAt, refreshedAt)) {
    res.status(409).json({
      error: 'No thank-you mark is available to refresh.',
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { id: existing.id },
    data: { thankedDriverAt: refreshedAt },
  });
  await recordEvent({
    type: 'journey_thanks_signal_refreshed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      refreshedAt: refreshedAt.toISOString(),
    },
  });
  res.json({
    refreshed: true,
    thanked: true,
    refreshedAt: refreshedAt.toISOString(),
    thankedDriverAt: attendance.thankedDriverAt,
  });
});

/**
 * Clear a previous arrived-at-worksite signal.
 * Manual only; not live GPS. Does not delete any commute feedback already left.
 */
router.post('/:id/clear-arrive-at-worksite', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`arrived-worksite:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many arrived-at-worksite signals. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'arrived-worksite' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_WORKSITE_ARRIVED_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
          worksite: true,
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  const leadMembership = journey.circle.memberships.find(
    (member) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const assignedDriverId = journey.driverId ?? leadMembership?.profileId ?? null;
  const canSignal =
    Boolean(membership)
    && !membership?.paused
    && (
      assignedDriverId === profile.id
      || membership?.role === MembershipRole.organiser
      || membership?.role === MembershipRole.driver
      || membership?.role === MembershipRole.backupDriver
    );
  if (!canSignal) {
    res.status(403).json({
      error: 'Only the journey driver or Circle organiser can clear arrival at worksite.',
    });
    return;
  }
  if (journey.state === JourneyState.completed) {
    res.status(409).json({
      error: 'Cannot clear arrived at worksite after this commute is marked complete.',
    });
    return;
  }
  if (!journey.driverArrivedAtWorksiteAt) {
    res.json({
      arrivedAtWorksite: false,
      alreadyCleared: true,
      driverArrivedAtWorksiteAt: null,
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
    });
    return;
  }
  const updated = await prisma.journeyOccurrence.update({
    where: { id },
    data: {
      driverArrivedAtWorksiteAt: null,
      feedbackReminderSentAt: null,
    },
  });
  await recordEvent({
    type: 'journey_arrived_at_worksite_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      meetingPointLabel: journey.circle.meetingPointLabel,
      worksiteName: journey.circle.worksite.name,
      driverProfileId: profile.id,
      previousDriverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Arrived at worksite cleared',
      body: `${profile.firstName} cleared the arrived-at-worksite signal. This is a manual signal, not live GPS.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    arrivedAtWorksite: false,
    alreadyCleared: false,
    driverArrivedAtWorksiteAt: updated.driverArrivedAtWorksiteAt,
    meetingPointLabel: journey.circle.meetingPointLabel,
    worksiteName: journey.circle.worksite.name,
  });
});

/**
 * Peer commute feedback after arrival at worksite.
 * Behavioural tags for drivers and passengers, not marketplace star ratings.
 */
router.post('/:id/feedback', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const parsed = commuteFeedbackBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid commute feedback.',
    });
    return;
  }
  const rate = checkRateLimit(`commute-feedback:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many commute feedback submissions. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'commute-feedback' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_FEEDBACK_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
      feedback: {
        where: { fromProfileId: profile.id },
        select: { aboutProfileId: true },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Leave commute feedback after the driver marks arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can leave commute feedback.' });
    return;
  }
  if (parsed.data.aboutProfileId === profile.id) {
    res.status(400).json({ error: 'You cannot leave commute feedback about yourself.' });
    return;
  }
  const aboutMembership = journey.circle.memberships.find(
    (member) => member.profileId === parsed.data.aboutProfileId,
  );
  if (!aboutMembership) {
    res.status(404).json({ error: 'Colleague not found on this journey Circle.' });
    return;
  }
  const uniqueTags = [...new Set(parsed.data.tags)];
  const existing = journey.feedback.find(
    (row) => row.aboutProfileId === parsed.data.aboutProfileId,
  );
  if (existing) {
    const updated = await prisma.journeyFeedback.update({
      where: {
        journeyId_fromProfileId_aboutProfileId: {
          journeyId: id,
          fromProfileId: profile.id,
          aboutProfileId: parsed.data.aboutProfileId,
        },
      },
      data: { tags: uniqueTags },
    });
    await recordEvent({
      type: 'journey_commute_feedback',
      actorUserId: req.userId,
      subjectType: 'journey',
      subjectId: id,
      payload: {
        aboutProfileId: parsed.data.aboutProfileId,
        tags: uniqueTags,
        updated: true,
      },
    });
    res.json({
      submitted: true,
      alreadySubmitted: true,
      aboutProfileId: updated.aboutProfileId,
      tags: updated.tags,
      tagOptions: listCommuteFeedbackTagOptions(),
    });
    return;
  }
  const created = await prisma.journeyFeedback.create({
    data: {
      journeyId: id,
      fromProfileId: profile.id,
      aboutProfileId: parsed.data.aboutProfileId,
      tags: uniqueTags,
    },
  });
  await recordEvent({
    type: 'journey_commute_feedback',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      aboutProfileId: parsed.data.aboutProfileId,
      tags: uniqueTags,
      updated: false,
    },
  });
  await notifyUser({
    userId: aboutMembership.profile.userId,
    type: NotificationType.system,
    title: 'Commute feedback received',
    body: `${profile.firstName} left behavioural commute feedback after today's journey. This is not a star rating.`,
    priority: NotificationPriority.normal,
  });

  const autoComplete = await tryAutoCompleteSettledJourney(prisma, {
    journeyId: id,
    state: journey.state,
    driverId: journey.driverId,
    driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
    worksiteId: journey.circle.worksiteId,
    memberships: journey.circle.memberships,
    actorUserId: req.userId ?? null,
    actorProfileId: profile.id,
  });

  res.json({
    submitted: true,
    alreadySubmitted: false,
    aboutProfileId: created.aboutProfileId,
    tags: created.tags,
    tagOptions: listCommuteFeedbackTagOptions(),
    allPeerFeedbackSettled: autoComplete.allPeerFeedbackSettled,
    allEligibleThanked: autoComplete.allEligibleThanked,
    journeyAutoCompleted: autoComplete.autoCompleted,
    driverMarkedCompleteAt: autoComplete.completedAt,
  });
});

/**
 * Clear mistaken peer commute feedback.
 * Optional aboutProfileId clears one colleague; otherwise clears all of the viewer's rows.
 * Manual only; not live GPS and not a star rating.
 */
router.post('/:id/clear-feedback', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const parsed = clearFeedbackBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid clear feedback request.',
    });
    return;
  }
  const rate = checkRateLimit(`commute-feedback:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many commute feedback submissions. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'commute-feedback' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_FEEDBACK_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot clear commute feedback before arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({
      error: 'Only an active Circle member can clear their commute feedback.',
    });
    return;
  }
  const aboutProfileId = parsed.data.aboutProfileId ?? null;
  if (aboutProfileId === profile.id) {
    res.status(400).json({ error: 'You cannot clear commute feedback about yourself.' });
    return;
  }
  if (aboutProfileId) {
    const aboutMembership = journey.circle.memberships.find(
      (member) => member.profileId === aboutProfileId,
    );
    if (!aboutMembership) {
      res.status(404).json({ error: 'Colleague not found on this journey Circle.' });
      return;
    }
  }
  const existing = await prisma.journeyFeedback.findMany({
    where: {
      journeyId: id,
      fromProfileId: profile.id,
      ...(aboutProfileId ? { aboutProfileId } : {}),
    },
  });
  if (existing.length === 0) {
    res.json({
      cleared: false,
      alreadyCleared: true,
      aboutProfileId,
      aboutProfileIds: [],
      count: 0,
    });
    return;
  }
  await prisma.journeyFeedback.deleteMany({
    where: {
      journeyId: id,
      fromProfileId: profile.id,
      ...(aboutProfileId ? { aboutProfileId } : {}),
    },
  });
  const aboutProfileIds = existing.map((row) => row.aboutProfileId);
  await recordEvent({
    type: 'journey_commute_feedback_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      aboutProfileId,
      aboutProfileIds,
      count: existing.length,
      bulk: !aboutProfileId,
      rows: existing.map((row) => ({
        aboutProfileId: row.aboutProfileId,
        previousTags: row.tags,
        previousUpdatedAt: row.updatedAt.toISOString(),
      })),
    },
  });
  for (const row of existing) {
    const aboutMembership = journey.circle.memberships.find(
      (member) => member.profileId === row.aboutProfileId,
    );
    if (!aboutMembership) continue;
    await notifyUser({
      userId: aboutMembership.profile.userId,
      type: NotificationType.system,
      title: 'Commute feedback cleared',
      body: `${profile.firstName} cleared their behavioural commute feedback for this journey. This is not a star rating.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    cleared: true,
    alreadyCleared: false,
    aboutProfileId,
    aboutProfileIds,
    count: existing.length,
  });
});

/**
 * One-tap reconfirm of commute feedback timestamps.
 * Optional aboutProfileId targets one colleague; otherwise refreshes all of the viewer's rows.
 * Re-stamps updatedAt without inventing live GPS.
 */
router.post('/:id/refresh-feedback-signal', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const parsed = refreshFeedbackBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid feedback refresh request.',
    });
    return;
  }
  const rate = checkRateLimit(`refresh-feedback:${req.userId ?? 'unknown'}`, 20, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many feedback refreshes. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'refresh-feedback' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_FEEDBACK_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (!journey.driverArrivedAtWorksiteAt) {
    res.status(409).json({
      error: 'Cannot refresh commute feedback before arrival at worksite.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({
      error: 'Only an active Circle member can refresh their commute feedback.',
    });
    return;
  }
  const aboutProfileId = parsed.data.aboutProfileId ?? null;
  const existing = await prisma.journeyFeedback.findMany({
    where: {
      journeyId: id,
      fromProfileId: profile.id,
      ...(aboutProfileId ? { aboutProfileId } : {}),
    },
    select: { id: true, aboutProfileId: true, updatedAt: true },
  });
  const refreshedAt = new Date();
  const active = existing.filter(
    (row) => !isCommuteFeedbackExpired(row.updatedAt, refreshedAt),
  );
  if (active.length === 0) {
    res.status(409).json({
      error: aboutProfileId
        ? 'No commute feedback for that colleague is available to refresh.'
        : 'No commute feedback is available to refresh.',
    });
    return;
  }
  await prisma.journeyFeedback.updateMany({
    where: {
      id: { in: active.map((row) => row.id) },
    },
    data: { updatedAt: refreshedAt },
  });
  await recordEvent({
    type: 'journey_feedback_signal_refreshed',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      refreshedAt: refreshedAt.toISOString(),
      aboutProfileIds: active.map((row) => row.aboutProfileId),
      count: active.length,
      targeted: Boolean(aboutProfileId),
    },
  });
  res.json({
    refreshed: true,
    refreshedAt: refreshedAt.toISOString(),
    aboutProfileId,
    count: existing.length,
  });
});

router.post('/:id/cancel', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`journey-cancel:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey cancellations. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'journey-cancel' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const schema = z.object({ reason: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reason' });
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const existing = await prisma.journeyOccurrence.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  try {
    assertTransition(existing.state, JourneyState.cancelled);
  } catch {
    res.status(400).json({ error: `Cannot cancel journey from state ${existing.state}` });
    return;
  }

  const journey = await prisma.journeyOccurrence.update({
    where: { id },
    data: { state: JourneyState.cancelled },
    include: {
      attendances: true,
      circle: { include: { memberships: { include: { profile: true } } } },
    },
  });
  const affected = journey.attendances.filter((a) => a.status === AttendanceStatus.travelling).length;
  await prisma.cancellationRecord.create({
    data: {
      journeyId: journey.id,
      cancelledById: profile.id,
      reason: parsed.data.reason,
      affectedPassengers: affected,
    },
  });
  await recordEvent({
    type: 'journey_cancelled',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: journey.id,
    payload: { reason: parsed.data.reason, affectedPassengers: affected },
  });

  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.cancellation,
      title: 'Journey cancelled',
      body: `${profile.firstName} cancelled the next commute. A backup may be needed.`,
      priority: NotificationPriority.urgent,
    });
  }

  const backupCandidates = journey.circle.memberships
    .filter((member) => member.profileId !== profile.id)
    .filter((member) => member.role === MembershipRole.driver
      || member.role === MembershipRole.backupDriver
      || member.role === MembershipRole.organiser
      || member.profile.role === 'driver'
      || member.profile.role === 'both')
    .map((member) => ({
      id: member.profile.id,
      firstName: member.profile.firstName,
      initials: member.profile.initials,
      role: member.role,
      availableSeats: member.profile.availableSeats,
    }));

  res.json({ journey, affectedPassengers: affected, backupCandidates });
});

router.post('/:id/backup', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`journey-backup:${req.userId ?? 'unknown'}`, 10, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many journey backup nominations. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'journey-backup' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const schema = z.object({ driverProfileId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid driver' });
    return;
  }
  const cancelled = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: { select: { userId: true, firstName: true } } } },
        },
      },
    },
  });
  if (!cancelled || cancelled.state !== JourneyState.cancelled) {
    res.status(400).json({ error: 'Journey is not cancelled' });
    return;
  }
  const actor = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!actor) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  if (!isVerificationCurrent(actor, actor.worksite.workplace)) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_JOURNEY_MESSAGE });
    return;
  }
  const backupDriverProfile = await prisma.profile.findUnique({
    where: { id: parsed.data.driverProfileId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (
    !backupDriverProfile
    || !isVerificationCurrent(backupDriverProfile, backupDriverProfile.worksite.workplace)
  ) {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_BACKUP_MESSAGE });
    return;
  }
  const replacement = await prisma.journeyOccurrence.create({
    data: {
      circleId: cancelled.circleId,
      // Offset by 1 minute to satisfy the unique ride key while keeping the same day.
      scheduledFor: new Date(cancelled.scheduledFor.getTime() + 60 * 1000),
      direction: cancelled.direction,
      state: JourneyState.scheduled,
      driverId: parsed.data.driverProfileId,
      attendances: {
        create: cancelled.circle.memberships.map((member) => ({
          profileId: member.profileId,
          status: AttendanceStatus.unsure,
        })),
      },
    },
    include: { circle: true },
  });
  await recordEvent({
    type: 'journey_backup_selected',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: cancelled.id,
    payload: {
      replacementJourneyId: replacement.id,
      driverProfileId: parsed.data.driverProfileId,
    },
  });
  const backupDriver = cancelled.circle.memberships.find(
    (member) => member.profileId === parsed.data.driverProfileId,
  );
  const circleName = cancelled.circle.name;
  for (const member of cancelled.circle.memberships) {
    if (member.profile.userId === req.userId) continue;
    const isBackupDriver = member.profileId === parsed.data.driverProfileId;
    await notifyUser({
      userId: member.profile.userId,
      type: isBackupDriver ? NotificationType.backupDriver : NotificationType.system,
      title: isBackupDriver ? 'You are covering this journey' : 'Backup journey arranged',
      body: isBackupDriver
        ? `You are the backup driver for the replacement journey on ${circleName}. Confirm attendance when ready.`
        : `A backup journey is now scheduled for ${circleName}${backupDriver ? ` with ${backupDriver.profile.firstName}` : ''}. Confirm attendance when ready.`,
      priority: NotificationPriority.actionRequired,
    });
  }
  res.json({ replacement });
});

async function toJourneyDto(journey: any, currentProfileId: string) {
  const confirmed = journey.attendances.filter(
    (a: any) => a.status === AttendanceStatus.travelling,
  ).length;
  const total = journey.circle.memberships?.length ?? journey.attendances.length;
  const myAttendance = journey.attendances.find((a: any) => a.profileId === currentProfileId);
  const leadMembership = journey.circle.memberships?.find(
    (member: { role: MembershipRole; profileId: string }) =>
      member.role === MembershipRole.organiser || member.role === MembershipRole.driver,
  );
  const driverProfileId = journey.driverId ?? leadMembership?.profileId ?? null;
  let driverProfile =
    journey.circle.memberships?.find(
      (member: { profileId: string; profile?: unknown }) => member.profileId === driverProfileId,
    )?.profile ?? null;
  if (!driverProfile && driverProfileId) {
    driverProfile = await prisma.profile.findUnique({ where: { id: driverProfileId } });
  }
  const acknowledgedAttendances = journey.attendances.filter(
    (a: { meetingPointAcknowledgedAt: Date | null }) => Boolean(a.meetingPointAcknowledgedAt),
  );
  const meetingPointAcknowledgedCount = acknowledgedAttendances.length;
  const waitingAttendances = journey.attendances.filter(
    (a: { waitingAtPickupAt: Date | null }) => Boolean(a.waitingAtPickupAt),
  );
  const waitingAtPickupCount = waitingAttendances.length;
  const spottedAttendances = journey.attendances.filter(
    (a: { spottedVehicleAt: Date | null }) => Boolean(a.spottedVehicleAt),
  );
  const spottedVehicleCount = spottedAttendances.length;
  const walkingAttendances = journey.attendances.filter(
    (a: { walkingToPickupAt: Date | null }) => Boolean(a.walkingToPickupAt),
  );
  const walkingToPickupCount = walkingAttendances.length;
  const delayNow = new Date();
  const passengerDelayedAttendances = journey.attendances.filter(
    (a: { passengerDelayedAt: Date | null; passengerDelayMinutes: number | null }) =>
      Boolean(a.passengerDelayedAt)
      && !isPastWorkingDay(a.passengerDelayedAt, delayNow)
      && a.passengerDelayMinutes != null
      && a.passengerDelayMinutes > 0,
  );
  const passengerDelayedCount = passengerDelayedAttendances.length;
  const skipNow = delayNow;
  const skippedAttendances = journey.attendances.filter(
    (a: { status: AttendanceStatus; skippedAt: Date | null }) =>
      a.status === AttendanceStatus.notTravelling
      && Boolean(a.skippedAt)
      && !isPastWorkingDay(a.skippedAt, skipNow),
  );
  const skippedTodayCount = skippedAttendances.length;
  const membershipNameById = new Map(
    (journey.circle.memberships ?? []).map(
      (member: { profileId: string; profile?: { firstName?: string } }) => [
        member.profileId,
        member.profile?.firstName?.trim() || 'Colleague',
      ],
    ),
  );
  const skippedTodayMembers = skippedAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const meetingPointAcknowledgedMembers = acknowledgedAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const waitingAtPickupMembers = waitingAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const spottedVehicleMembers = spottedAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const walkingToPickupMembers = walkingAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const boardedAttendances = journey.attendances.filter(
    (a: { boardedAt: Date | null }) => Boolean(a.boardedAt),
  );
  const boardedCount = boardedAttendances.length;
  const boardedMembers = boardedAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const passengerArrivedAttendances = journey.attendances.filter(
    (a: { passengerArrivedAtWorksiteAt: Date | null }) =>
      Boolean(a.passengerArrivedAtWorksiteAt),
  );
  const passengerArrivedAtWorksiteCount = passengerArrivedAttendances.length;
  const passengerArrivedAtWorksiteMembers = passengerArrivedAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const confirmedAttendances = journey.attendances.filter(
    (a: { status: AttendanceStatus }) => a.status === AttendanceStatus.travelling,
  );
  const confirmedMembers = confirmedAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const attendanceStatusByProfileId = new Map(
    (journey.attendances ?? []).map(
      (a: { profileId: string; status: AttendanceStatus }) => [a.profileId, a.status],
    ),
  );
  const awaitingConfirmationMembers = (journey.circle.memberships ?? [])
    .filter((member: { paused?: boolean }) => !member.paused)
    .filter((member: { profileId: string }) => {
      const status = attendanceStatusByProfileId.get(member.profileId);
      return !status || status === AttendanceStatus.unsure;
    })
    .map((member: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: member.profileId,
      firstName:
        member.profile?.firstName?.trim()
        || membershipNameById.get(member.profileId)
        || 'Colleague',
    }));
  const awaitingConfirmationCount = awaitingConfirmationMembers.length;
  const expectedAttendances = journey.attendances.filter(
    (a: { status: AttendanceStatus; boardedAt: Date | null }) =>
      a.status === AttendanceStatus.travelling && !a.boardedAt,
  );
  const expectedAtPickupCount = expectedAttendances.length;
  const expectedAtPickupMembers = expectedAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const travellingToWorksiteAttendances = journey.attendances.filter(
    (a: {
      boardedAt: Date | null;
      passengerArrivedAtWorksiteAt: Date | null;
      status: AttendanceStatus;
    }) =>
      Boolean(a.boardedAt)
      && !a.passengerArrivedAtWorksiteAt
      && a.status !== AttendanceStatus.notTravelling,
  );
  const travellingToWorksiteCount = travellingToWorksiteAttendances.length;
  const travellingToWorksiteMembers = travellingToWorksiteAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const myAck = journey.attendances.find((a: { profileId: string }) => a.profileId === currentProfileId);
  const myPassengerDelayedAt = myAck?.passengerDelayedAt ?? null;
  const passengerDelayedByMeActive = Boolean(myPassengerDelayedAt)
    && !isPastWorkingDay(myPassengerDelayedAt, delayNow)
    && myAck?.passengerDelayMinutes != null
    && myAck.passengerDelayMinutes > 0;
  const driverDelayedAtActive = journey.driverDelayedAt
    && !isPastWorkingDay(journey.driverDelayedAt, delayNow)
    ? journey.driverDelayedAt
    : null;
  const driverDelayMinutesActive = driverDelayedAtActive
    ? (journey.driverDelayMinutes ?? null)
    : null;
  const delayWorkingDayNote = (Boolean(driverDelayedAtActive) || passengerDelayedByMeActive)
    ? 'Delay marks clear after the working day (UTC).'
    : null;
  const myMembership = journey.circle.memberships?.find(
    (member: { profileId: string; role: MembershipRole; paused?: boolean }) =>
      member.profileId === currentProfileId,
  );
  const isDriverActor =
    Boolean(myMembership)
    && !myMembership?.paused
    && (
      driverProfileId === currentProfileId
      || myMembership?.role === MembershipRole.organiser
      || myMembership?.role === MembershipRole.driver
      || myMembership?.role === MembershipRole.backupDriver
    );
  const canMarkDriverEnRoute =
    isDriverActor
    && !journey.driverDepartedForPickupAt
    && !journey.driverArrivedAtPickupAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearDriverEnRoute =
    isDriverActor
    && Boolean(journey.driverDepartedForPickupAt)
    && !journey.driverArrivedAtPickupAt
    && !journey.driverLookingAtPickupAt
    && !journey.driverLastCallAt
    && !journey.driverReadyToBoardAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkDriverArrived =
    isDriverActor
    && !journey.driverArrivedAtPickupAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearDriverArrived =
    isDriverActor
    && Boolean(journey.driverArrivedAtPickupAt)
    && !journey.driverLookingAtPickupAt
    && !journey.driverLastCallAt
    && !journey.driverReadyToBoardAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkDriverLooking =
    isDriverActor
    && !journey.driverLookingAtPickupAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearDriverLooking =
    isDriverActor
    && Boolean(journey.driverLookingAtPickupAt)
    && !journey.driverLastCallAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkDriverLastCall =
    isDriverActor
    && !journey.driverLastCallAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearDriverLastCall =
    isDriverActor
    && Boolean(journey.driverLastCallAt)
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkDriverReadyToBoard =
    isDriverActor
    && !journey.driverReadyToBoardAt
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearDriverReadyToBoard =
    isDriverActor
    && Boolean(journey.driverReadyToBoardAt)
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkJourneyUnderway =
    isDriverActor
    && !journey.driverUnderwayToWorksiteAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearJourneyUnderway =
    isDriverActor
    && Boolean(journey.driverUnderwayToWorksiteAt)
    && !journey.driverArrivedAtWorksiteAt;
  const journeyCompleted = journey.state === JourneyState.completed;
  const canMarkArrivedAtWorksite =
    isDriverActor && !journey.driverArrivedAtWorksiteAt && !journeyCompleted;
  const canClearArrivedAtWorksite =
    isDriverActor
    && Boolean(journey.driverArrivedAtWorksiteAt)
    && !journeyCompleted;
  const canMarkJourneyComplete =
    isDriverActor
    && Boolean(journey.driverArrivedAtWorksiteAt)
    && !journeyCompleted;
  const archiveWindowHours = normalizeCompletedJourneyArchiveWindowHours(
    journey.circle?.worksite?.workplace?.completedJourneyArchiveWindowHours,
  );
  const completedWithinArchiveWindow = journeyCompleted
    && !isCompletedJourneyPastArchiveWindow(
      journey.driverMarkedCompleteAt,
      archiveWindowHours,
    );
  const canClearJourneyComplete = isDriverActor && completedWithinArchiveWindow;
  const journeyCompleteExpiresAt = completedWithinArchiveWindow
    && journey.driverMarkedCompleteAt
    ? completedJourneyArchiveAt(journey.driverMarkedCompleteAt, archiveWindowHours)
    : null;
  const journeyCompleteWorkingDayNote = completedWithinArchiveWindow
    ? `Completed journeys archive after ${archiveWindowHours} hours.`
    : null;
  const canMarkDriverDelayed =
    isDriverActor && !journey.driverArrivedAtWorksiteAt;
  const canClearDriverDelayed =
    isDriverActor
    && !journey.driverArrivedAtWorksiteAt
    && Boolean(driverDelayedAtActive || driverDelayMinutesActive != null);
  const canMarkWaitingAtPickup =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.circle.meetingPointLabel)
    && myAck?.status !== AttendanceStatus.notTravelling
    && !myAck?.waitingAtPickupAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearWaitingAtPickup =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(myAck?.waitingAtPickupAt)
    && !myAck?.boardedAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearMeetingPointAcknowledged =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(myAck?.meetingPointAcknowledgedAt)
    && !myAck?.walkingToPickupAt
    && !myAck?.waitingAtPickupAt
    && !myAck?.boardedAt
    && !myAck?.spottedVehicleAt
    && !myAck?.passengerDelayedAt
    && myAck?.passengerDelayMinutes == null
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkSpottedVehicle =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.circle.meetingPointLabel)
    && myAck?.status !== AttendanceStatus.notTravelling
    && !myAck?.spottedVehicleAt
    && !myAck?.boardedAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearSpottedVehicle =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(myAck?.spottedVehicleAt)
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkWalkingToPickup =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.circle.meetingPointLabel)
    && myAck?.status !== AttendanceStatus.notTravelling
    && !myAck?.walkingToPickupAt
    && !myAck?.waitingAtPickupAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearWalkingToPickup =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(myAck?.walkingToPickupAt)
    && !myAck?.waitingAtPickupAt
    && !myAck?.boardedAt
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkPassengerDelayed =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.circle.meetingPointLabel)
    && myAck?.status !== AttendanceStatus.notTravelling
    && !myAck?.walkingToPickupAt
    && !myAck?.waitingAtPickupAt
    && !myAck?.boardedAt
    && !passengerDelayedByMeActive
    && !journey.driverArrivedAtWorksiteAt;
  const canClearPassengerDelayed =
    Boolean(myMembership)
    && !myMembership?.paused
    && !journey.driverArrivedAtWorksiteAt
    && passengerDelayedByMeActive;
  const skippedTodayByMeActive = myAck?.status === AttendanceStatus.notTravelling
    && Boolean(myAck?.skippedAt)
    && !isPastWorkingDay(myAck.skippedAt, skipNow);
  const skippedTodayExpiredPendingClear = myAck?.status === AttendanceStatus.notTravelling
    && Boolean(myAck?.skippedAt)
    && isPastWorkingDay(myAck.skippedAt, skipNow);
  const canSkipToday =
    Boolean(myMembership)
    && !myMembership?.paused
    && !skippedTodayByMeActive
    && myAck?.status !== AttendanceStatus.notTravelling
    && !myAck?.boardedAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearSkipToday =
    Boolean(myMembership)
    && !myMembership?.paused
    && (skippedTodayByMeActive || skippedTodayExpiredPendingClear)
    && !journey.driverArrivedAtWorksiteAt;
  const skipWorkingDayNote = (skippedTodayByMeActive || skippedTodayCount > 0)
    ? 'Skip-today marks clear after the working day (UTC).'
    : null;
  const canMarkBoarded =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.circle.meetingPointLabel)
    && myAck?.status !== AttendanceStatus.notTravelling
    && !myAck?.boardedAt
    && !journey.driverArrivedAtWorksiteAt;
  const canClearBoarded =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(myAck?.boardedAt)
    && !journey.driverArrivedAtWorksiteAt;
  const canMarkPassengerArrivedAtWorksite =
    Boolean(myMembership)
    && !myMembership?.paused
    && myAck?.status !== AttendanceStatus.notTravelling
    && !myAck?.passengerArrivedAtWorksiteAt
    && (
      Boolean(myAck?.boardedAt)
      || Boolean(journey.driverUnderwayToWorksiteAt)
      || Boolean(journey.driverArrivedAtWorksiteAt)
    );
  const canClearPassengerArrivedAtWorksite =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(myAck?.passengerArrivedAtWorksiteAt);
  const feedbackRows = journey.feedback
    ?? await prisma.journeyFeedback.findMany({
      where: { journeyId: journey.id },
      select: {
        fromProfileId: true,
        aboutProfileId: true,
        updatedAt: true,
        tags: true,
      },
    });
  const myFeedbackRows = feedbackRows.filter(
    (row: { fromProfileId: string }) => row.fromProfileId === currentProfileId,
  ) as Array<{
    fromProfileId: string;
    aboutProfileId: string;
    updatedAt?: Date | string | null;
    tags?: string[] | null;
  }>;
  const feedbackNow = new Date();
  const activeMyFeedbackRows = myFeedbackRows.filter(
    (row) => !isCommuteFeedbackExpired(row.updatedAt, feedbackNow),
  );
  const submittedAtByProfileId: Record<string, string> = {};
  const submittedTagsByProfileId: Record<string, string[]> = {};
  let feedbackSubmittedAt: Date | null = null;
  for (const row of activeMyFeedbackRows) {
    const updatedAt = row.updatedAt;
    if (updatedAt) {
      const next = updatedAt instanceof Date ? updatedAt : new Date(updatedAt);
      if (!Number.isNaN(next.getTime())) {
        submittedAtByProfileId[row.aboutProfileId] = next.toISOString();
        if (!feedbackSubmittedAt || next.getTime() > feedbackSubmittedAt.getTime()) {
          feedbackSubmittedAt = next;
        }
      }
    }
    submittedTagsByProfileId[row.aboutProfileId] = (row.tags ?? []).map(String);
  }
  const feedbackTargets = buildCommuteFeedbackTargets({
    currentProfileId,
    members: (journey.circle.memberships ?? []).map(
      (member: { profileId: string; profile?: { firstName?: string } }) => ({
        profileId: member.profileId,
        firstName: member.profile?.firstName ?? 'Colleague',
      }),
    ),
    submittedAboutIds: activeMyFeedbackRows.map((row) => row.aboutProfileId),
    submittedAtByProfileId,
    submittedTagsByProfileId,
    now: feedbackNow,
  });
  const canLeaveFeedback =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.driverArrivedAtWorksiteAt)
    && !journeyCompleted
    && feedbackTargets.some((target) => !target.alreadySubmitted);
  const canClearFeedback =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.driverArrivedAtWorksiteAt)
    && activeMyFeedbackRows.length > 0;
  const canChangeFeedback =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.driverArrivedAtWorksiteAt)
    && !journeyCompleted
    && activeMyFeedbackRows.length > 0;
  const feedbackExpiresAt = feedbackSubmittedAt
    ? commuteFeedbackExpiresAt(feedbackSubmittedAt)
    : null;
  const feedbackWorkingDayNote = feedbackSubmittedAt
    ? 'Peer feedback tags clear after the working day (UTC).'
    : null;
  const thanksNow = feedbackNow;
  const thanksAttendances = journey.attendances.filter(
    (a: { thankedDriverAt: Date | null }) => (
      Boolean(a.thankedDriverAt)
      && !isPastWorkingDay(a.thankedDriverAt, thanksNow)
    ),
  );
  const thanksCount = thanksAttendances.length;
  const thanksMembers = thanksAttendances.map(
    (a: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: a.profileId,
      firstName:
        a.profile?.firstName?.trim()
        || membershipNameById.get(a.profileId)
        || 'Colleague',
    }),
  );
  const myThanksAt = myAck?.thankedDriverAt ?? null;
  const thankedByMe = Boolean(myThanksAt) && !isPastWorkingDay(myThanksAt, thanksNow);
  const canThankDriver =
    Boolean(myMembership)
    && !myMembership?.paused
    && Boolean(journey.driverArrivedAtWorksiteAt)
    && driverProfileId !== currentProfileId
    && myAck?.status !== AttendanceStatus.notTravelling
    && !thankedByMe;
  const canClearThanks =
    Boolean(myMembership)
    && !myMembership?.paused
    && thankedByMe;
  const allEligibleThanked = areAllEligiblePassengersThanked({
    driverProfileId,
    memberships: journey.circle.memberships ?? [],
    attendances: journey.attendances ?? [],
    driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt,
    now: thanksNow,
  });
  const thanksExpiresAt = thankedByMe && myThanksAt
    ? workingDayExpiresAt(myThanksAt)
    : null;
  const thanksWorkingDayNote = thankedByMe
    ? 'Thank-you marks clear after the working day (UTC).'
    : null;
  const thankedProfileIds = new Set(
    thanksAttendances.map((a: { profileId: string }) => a.profileId),
  );
  const thanksPendingMembers = (journey.circle.memberships ?? [])
    .filter((member: { paused?: boolean; profileId: string }) => {
      if (member.paused) return false;
      if (driverProfileId && member.profileId === driverProfileId) return false;
      const status = attendanceStatusByProfileId.get(member.profileId);
      return status !== AttendanceStatus.notTravelling;
    })
    .filter((member: { profileId: string }) => !thankedProfileIds.has(member.profileId))
    .map((member: { profileId: string; profile?: { firstName?: string } }) => ({
      profileId: member.profileId,
      firstName:
        member.profile?.firstName?.trim()
        || membershipNameById.get(member.profileId)
        || 'Colleague',
    }));
  const tripCard = buildJourneyTripCard({
    journeyId: journey.id,
    departureWindow: departureWindowForJourney(
      journey.circle,
      journey.direction,
    ),
    meetingPointLabel: journey.circle.meetingPointLabel,
    pickupRecognitionNote: journey.circle.pickupRecognitionNote ?? null,
    meetingPlaceId: journey.circle.meetingPlaceId,
    meetingPlaceApproxLatitude: journey.circle.meetingPlaceApproxLatitude,
    meetingPlaceApproxLongitude: journey.circle.meetingPlaceApproxLongitude,
    worksiteName: journey.circle.worksite?.name ?? 'Worksite',
    workplaceName: journey.circle.worksite?.workplace?.name ?? 'Workplace',
    worksiteApproxLatitude: journey.circle.worksite?.approxLatitude ?? null,
    worksiteApproxLongitude: journey.circle.worksite?.approxLongitude ?? null,
    driverFirstName: driverProfile?.firstName ?? null,
    vehicleSummary: driverProfile?.vehicleSummary ?? null,
    vehicleColour: driverProfile?.vehicleColour ?? null,
    vehicleRegistration: driverProfile?.vehicleRegistration ?? null,
    plannedWorksiteArrivalMinutes: driverProfile?.arrivalMinutes ?? null,
    meetingPointAcknowledgedCount,
    meetingPointAcknowledgedByMe: Boolean(myAck?.meetingPointAcknowledgedAt),
    meetingPointAcknowledgedAt: myAck?.meetingPointAcknowledgedAt ?? null,
    canClearMeetingPointAcknowledged,
    meetingPointAcknowledgedMembers,
    waitingAtPickupCount,
    waitingAtPickupByMe: Boolean(myAck?.waitingAtPickupAt),
    waitingAtPickupAt: myAck?.waitingAtPickupAt ?? null,
    canMarkWaitingAtPickup,
    canClearWaitingAtPickup,
    waitingAtPickupMembers,
    spottedVehicleCount,
    spottedVehicleByMe: Boolean(myAck?.spottedVehicleAt),
    spottedVehicleAt: myAck?.spottedVehicleAt ?? null,
    canMarkSpottedVehicle,
    canClearSpottedVehicle,
    spottedVehicleMembers,
    walkingToPickupCount,
    walkingToPickupByMe: Boolean(myAck?.walkingToPickupAt),
    walkingToPickupAt: myAck?.walkingToPickupAt ?? null,
    canMarkWalkingToPickup,
    canClearWalkingToPickup,
    walkingToPickupMembers,
    passengerDelayedCount,
    passengerDelayedByMe: passengerDelayedByMeActive,
    passengerDelayedAt: passengerDelayedByMeActive ? myPassengerDelayedAt : null,
    passengerDelayMinutes: passengerDelayedByMeActive
      ? (myAck?.passengerDelayMinutes ?? null)
      : null,
    delayWorkingDayNote,
    passengerDelayedMembers: passengerDelayedAttendances.map(
      (a: {
        profileId: string;
        passengerDelayMinutes: number | null;
        profile?: { firstName?: string };
      }) => ({
        profileId: a.profileId,
        firstName:
          a.profile?.firstName?.trim()
          || membershipNameById.get(a.profileId)
          || 'Colleague',
        delayMinutes: a.passengerDelayMinutes ?? 0,
      }),
    ),
    canMarkPassengerDelayed,
    canClearPassengerDelayed,
    skippedTodayCount,
    skippedTodayByMe: skippedTodayByMeActive,
    skippedTodayAt: skippedTodayByMeActive ? (myAck?.skippedAt ?? null) : null,
    canSkipToday,
    canClearSkipToday,
    skipWorkingDayNote,
    skippedTodayMembers,
    expectedAtPickupCount,
    expectedAtPickupByMe:
      myAck?.status === AttendanceStatus.travelling && !myAck?.boardedAt,
    expectedAtPickupMembers,
    travellingToWorksiteCount,
    travellingToWorksiteByMe:
      Boolean(myAck?.boardedAt) && !myAck?.passengerArrivedAtWorksiteAt,
    travellingToWorksiteMembers,
    boardedCount,
    boardedByMe: Boolean(myAck?.boardedAt),
    boardedAt: myAck?.boardedAt ?? null,
    canMarkBoarded,
    canClearBoarded,
    boardedMembers,
    passengerArrivedAtWorksiteCount,
    passengerArrivedAtWorksiteByMe: Boolean(myAck?.passengerArrivedAtWorksiteAt),
    passengerArrivedAtWorksiteAt: myAck?.passengerArrivedAtWorksiteAt ?? null,
    canMarkPassengerArrivedAtWorksite,
    canClearPassengerArrivedAtWorksite,
    passengerArrivedAtWorksiteMembers,
    seatCapacity: journey.circle.seats ?? null,
    confirmedCount: confirmed,
    confirmedByMe: myAck?.status === AttendanceStatus.travelling,
    confirmedMembers,
    awaitingConfirmationCount,
    awaitingConfirmationByMe:
      Boolean(myMembership)
      && !myMembership?.paused
      && (!myAck || myAck.status === AttendanceStatus.unsure),
    awaitingConfirmationMembers,
    driverDepartedForPickupAt: journey.driverDepartedForPickupAt ?? null,
    driverArrivedAtPickupAt: journey.driverArrivedAtPickupAt ?? null,
    driverLookingAtPickupAt: journey.driverLookingAtPickupAt ?? null,
    driverLastCallAt: journey.driverLastCallAt ?? null,
    driverReadyToBoardAt: journey.driverReadyToBoardAt ?? null,
    driverUnderwayToWorksiteAt: journey.driverUnderwayToWorksiteAt ?? null,
    driverArrivedAtWorksiteAt: journey.driverArrivedAtWorksiteAt ?? null,
    driverDelayedAt: driverDelayedAtActive,
    driverDelayMinutes: driverDelayMinutesActive,
    canMarkDriverEnRoute,
    canClearDriverEnRoute,
    canMarkDriverArrived,
    canClearDriverArrived,
    canMarkDriverLooking,
    canClearDriverLooking,
    canMarkDriverLastCall,
    canClearDriverLastCall,
    canMarkDriverReadyToBoard,
    canClearDriverReadyToBoard,
    canMarkJourneyUnderway,
    canClearJourneyUnderway,
    allTravellingBoarded: areAllTravellingPassengersBoarded({
      driverProfileId: journey.driverId ?? leadMembership?.profileId ?? null,
      attendances: journey.attendances ?? [],
    }),
    canMarkArrivedAtWorksite,
    canClearArrivedAtWorksite,
    journeyCompleted,
    driverMarkedCompleteAt: journey.driverMarkedCompleteAt ?? null,
    canMarkJourneyComplete,
    canClearJourneyComplete,
    journeyCompleteExpiresAt,
    journeyCompleteWorkingDayNote,
    thanksCount,
    thankedByMe,
    thankedDriverAt: thankedByMe ? myThanksAt : null,
    canThankDriver,
    canClearThanks,
    thanksExpiresAt,
    thanksWorkingDayNote,
    costShareAgreement: journey.circle.costShareAgreement ?? null,
    costShareAmountPence: journey.circle.costShareAmountPence ?? null,
    allEligibleThanked,
    thanksMembers,
    thanksPendingMembers,
    canMarkDriverDelayed,
    canClearDriverDelayed,
    feedbackTargets,
    feedbackSubmittedAt,
    feedbackExpiresAt,
    feedbackWorkingDayNote,
    canLeaveFeedback,
    canClearFeedback,
    canChangeFeedback,
    feedbackTagOptions: listCommuteFeedbackTagOptions(),
  });
  return {
    id: journey.id,
    circleId: journey.circleId,
    scheduledFor: journey.scheduledFor,
    state: journey.state,
    confirmedCount: confirmed,
    totalCount: total,
    myStatus: myAttendance?.status ?? null,
    tripCard,
    members: journey.attendances.map((a: any) => ({
      id: a.profile.id,
      firstName: a.profile.firstName,
      initials: a.profile.initials,
      status: a.status,
    })),
    cancellations: journey.cancellations.map((c: any) => ({
      id: c.id,
      reason: c.reason,
      affectedPassengers: c.affectedPassengers,
    })),
  };
}

const locationShareBody = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

/**
 * Journey-only opt-in: share a coarsened approximate location with Circle peers on this commute.
 * Not continuous home GPS; cleared when sharing stops or the journey is no longer active.
 */
router.post('/:id/location-share', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`location-share:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many location-share updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'location-share' },
    );
    return;
  }
  const parsed = locationShareBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'latitude and longitude are required as valid WGS84 numbers.' });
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_LOCATION_SHARE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  if (
    journey.state !== JourneyState.scheduled
    && journey.state !== JourneyState.awaitingConfirmation
    && journey.state !== JourneyState.confirmed
  ) {
    res.status(409).json({
      error: `Cannot share location while the journey is ${journey.state}.`,
    });
    return;
  }
  if (journey.driverMarkedCompleteAt) {
    res.status(409).json({
      error: 'Cannot share location after the commute is marked complete.',
    });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can share journey location.' });
    return;
  }
  const coarsened = coarsenCoordinates(parsed.data.latitude, parsed.data.longitude);
  const sharedAt = new Date();
  const attendance = await prisma.attendance.upsert({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    create: {
      journeyId: id,
      profileId: profile.id,
      status: AttendanceStatus.unsure,
      locationSharingEnabled: true,
      approxSharedLatitude: coarsened.approxLatitude,
      approxSharedLongitude: coarsened.approxLongitude,
      locationSharedAt: sharedAt,
    },
    update: {
      locationSharingEnabled: true,
      approxSharedLatitude: coarsened.approxLatitude,
      approxSharedLongitude: coarsened.approxLongitude,
      locationSharedAt: sharedAt,
    },
  });
  await recordEvent({
    type: 'journey_location_share_updated',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      approxLatitude: coarsened.approxLatitude,
      approxLongitude: coarsened.approxLongitude,
      locationSharedAt: sharedAt.toISOString(),
    },
  });
  for (const member of journey.circle.memberships) {
    if (member.profileId === profile.id || member.paused) continue;
    await notifyUser({
      userId: member.profile.userId,
      type: NotificationType.system,
      title: 'Colleague shared approximate location',
      body: `${profile.firstName} shared an approximate location for this journey only. Exact home addresses are never shared.`,
      priority: NotificationPriority.normal,
    });
  }
  res.json({
    sharing: true,
    approxLatitude: attendance.approxSharedLatitude,
    approxLongitude: attendance.approxSharedLongitude,
    locationSharedAt: attendance.locationSharedAt,
    note: 'Approximate journey-only share. Coordinates are coarsened and not continuous home GPS.',
  });
});

/**
 * Stop sharing approximate location for this journey.
 */
router.post('/:id/clear-location-share', requireAuth, withIdempotency, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`location-share:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many location-share updates. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'location-share' },
    );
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
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_FOR_LOCATION_SHARE_MESSAGE });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: { include: { profile: true } },
        },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can clear journey location sharing.' });
    return;
  }
  const existing = await prisma.attendance.findUnique({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
  });
  if (!existing?.locationSharingEnabled) {
    res.json({
      sharing: false,
      alreadyCleared: true,
      approxLatitude: null,
      approxLongitude: null,
      locationSharedAt: null,
    });
    return;
  }
  const attendance = await prisma.attendance.update({
    where: { journeyId_profileId: { journeyId: id, profileId: profile.id } },
    data: {
      locationSharingEnabled: false,
      approxSharedLatitude: null,
      approxSharedLongitude: null,
      locationSharedAt: null,
    },
  });
  await recordEvent({
    type: 'journey_location_share_cleared',
    actorUserId: req.userId,
    subjectType: 'journey',
    subjectId: id,
    payload: {
      attendanceId: attendance.id,
      previousLocationSharedAt: existing.locationSharedAt?.toISOString() ?? null,
    },
  });
  res.json({
    sharing: false,
    alreadyCleared: false,
    approxLatitude: null,
    approxLongitude: null,
    locationSharedAt: null,
  });
});

/**
 * List active coarsened location shares for peers on this journey.
 */
router.get('/:id/location-shares', requireAuth, async (req: AuthRequest, res) => {
  const id = paramId(req, 'id');
  if (!id) { res.status(400).json({ error: 'Invalid id' }); return; }
  const rate = checkRateLimit(`location-share:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many location-share reads. Please wait a minute.',
      { actorUserId: req.userId, keyPrefix: 'location-share' },
    );
    return;
  }
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const journey = await prisma.journeyOccurrence.findUnique({
    where: { id },
    include: {
      circle: {
        include: {
          memberships: true,
        },
      },
      attendances: {
        include: { profile: true },
      },
    },
  });
  if (!journey) {
    res.status(404).json({ error: 'Journey not found' });
    return;
  }
  const membership = journey.circle.memberships.find(
    (member) => member.profileId === profile.id,
  );
  if (!membership || membership.paused) {
    res.status(403).json({ error: 'Only active Circle members can view journey location shares.' });
    return;
  }
  const pins = buildLocationSharePins({
    viewerProfileId: profile.id,
    shares: journey.attendances.map((attendance) => ({
      profileId: attendance.profileId,
      firstName: attendance.profile.firstName,
      initials: attendance.profile.initials,
      locationSharingEnabled: attendance.locationSharingEnabled,
      approxSharedLatitude: attendance.approxSharedLatitude,
      approxSharedLongitude: attendance.approxSharedLongitude,
      locationSharedAt: attendance.locationSharedAt,
    })),
  });
  const mine = pins.find((pin) => pin.isMe) ?? null;
  res.json({
    note:
      'Approximate journey-only peer locations. Coordinates are coarsened and expire after 30 minutes without refresh. Exact home addresses are never shared.',
    sharingByMe: Boolean(mine),
    pins,
  });
});

export default router;
