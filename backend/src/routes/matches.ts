import { Router } from 'express';
import { prisma } from '../lib/prisma';
import {
  MATCH_WEIGHT_CAPS,
  rankMatches,
  scoreMatch,
  type MatchProfile,
} from '../lib/matching';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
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
  };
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
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const candidates = await prisma.profile.findMany({
    where: {
      worksiteId: profile.worksiteId,
      id: { not: profile.id },
    },
  });

  const matches = rankMatches(
    toMatchProfile(profile),
    candidates.map(toMatchProfile),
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
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  const candidateId = String(req.params.candidateProfileId);
  const candidate = await prisma.profile.findFirst({
    where: {
      id: candidateId,
      worksiteId: profile.worksiteId,
    },
  });
  if (!candidate) {
    res.status(404).json({ error: 'Match candidate not found' });
    return;
  }
  const match = scoreMatch(toMatchProfile(profile), toMatchProfile(candidate));
  res.json({ match, weightCaps: MATCH_WEIGHT_CAPS });
});

export default router;
