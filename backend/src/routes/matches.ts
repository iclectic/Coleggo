import { Router } from 'express';
import { prisma } from '../lib/prisma';
import {
  MATCH_WEIGHT_CAPS,
  rankMatches,
  scoreMatch,
  type MatchProfile,
} from '../lib/matching';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import {
  WORKPLACE_VERIFICATION_REQUIRED_MESSAGE,
  isVerificationCurrent,
} from '../lib/workplaceAccess';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

function toMatchProfile(profile: {
  id: string;
  firstName: string;
  initials: string;
  role: MatchProfile['role'];
  worksiteId: string;
  homeArea: string;
  corridor: string;
  postcodeDistrict: string | null;
  approxLatitude: number | null;
  approxLongitude: number | null;
  days: number[];
  arrivalMinutes: number;
  departureMinutes: number;
  availableSeats: number;
  vehicleSummary: string | null;
  vehicleColour: string | null;
  vehicleRegistration: string | null;
}): MatchProfile {
  return {
    id: profile.id,
    firstName: profile.firstName,
    initials: profile.initials,
    role: profile.role,
    worksiteId: profile.worksiteId,
    homeArea: profile.homeArea,
    corridor: profile.corridor,
    postcodeDistrict: profile.postcodeDistrict,
    approxLatitude: profile.approxLatitude,
    approxLongitude: profile.approxLongitude,
    days: profile.days,
    arrivalMinutes: profile.arrivalMinutes,
    departureMinutes: profile.departureMinutes,
    availableSeats: profile.availableSeats,
    vehicleSummary: profile.vehicleSummary,
    vehicleColour: profile.vehicleColour,
    vehicleRegistration: profile.vehicleRegistration,
  };
}

async function loadVerifiedProfile(userId: string | undefined) {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!profile) {
    return { kind: 'missing' as const };
  }
  if (!isVerificationCurrent(profile, profile.worksite.workplace)) {
    return { kind: 'unverified' as const, profile };
  }
  return { kind: 'ok' as const, profile };
}

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`match:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many match requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'match' },
    );
    return;
  }
  const loaded = await loadVerifiedProfile(req.userId);
  if (loaded.kind === 'missing') {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  if (loaded.kind === 'unverified') {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_MESSAGE });
    return;
  }

  const candidates = await prisma.profile.findMany({
    where: {
      worksiteId: loaded.profile.worksiteId,
      id: { not: loaded.profile.id },
      workplaceVerified: true,
    },
    include: { worksite: { include: { workplace: true } } },
  });

  const trusted = candidates.filter((candidate) =>
    isVerificationCurrent(candidate, candidate.worksite.workplace),
  );

  const matches = rankMatches(
    toMatchProfile(loaded.profile),
    trusted.map(toMatchProfile),
  );

  res.json({ matches, weightCaps: MATCH_WEIGHT_CAPS });
});

router.get('/:candidateProfileId', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`match:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many match requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'match' },
    );
    return;
  }
  const loaded = await loadVerifiedProfile(req.userId);
  if (loaded.kind === 'missing') {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  if (loaded.kind === 'unverified') {
    res.status(403).json({ error: WORKPLACE_VERIFICATION_REQUIRED_MESSAGE });
    return;
  }
  const candidateId = String(req.params.candidateProfileId);
  const candidate = await prisma.profile.findFirst({
    where: {
      id: candidateId,
      worksiteId: loaded.profile.worksiteId,
      workplaceVerified: true,
    },
    include: { worksite: { include: { workplace: true } } },
  });
  if (!candidate || !isVerificationCurrent(candidate, candidate.worksite.workplace)) {
    res.status(404).json({ error: 'Match candidate not found' });
    return;
  }
  const match = scoreMatch(toMatchProfile(loaded.profile), toMatchProfile(candidate));
  res.json({ match, weightCaps: MATCH_WEIGHT_CAPS });
});

export default router;
