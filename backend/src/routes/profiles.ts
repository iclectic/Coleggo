import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { paramId, requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/** Privacy-preserving colleague profile for worksite-scoped directory lookups. */
function publicProfile(profile: {
  id: string;
  firstName: string;
  initials: string;
  role: string;
  worksiteId: string;
  homeArea: string;
  corridor: string;
  days: number[];
  arrivalMinutes: number;
  departureMinutes: number;
  availableSeats: number;
  vehicleSummary: string | null;
  vehicleColour: string | null;
  vehicleRegistration: string | null;
  workplaceVerified: boolean;
  worksite: { workplaceId: string };
}) {
  return {
    id: profile.id,
    firstName: profile.firstName,
    initials: profile.initials,
    role: profile.role,
    workplaceId: profile.worksite.workplaceId,
    worksiteId: profile.worksiteId,
    homeArea: profile.homeArea,
    corridor: profile.corridor,
    days: profile.days,
    arrivalMinutes: profile.arrivalMinutes,
    departureMinutes: profile.departureMinutes,
    availableSeats: profile.availableSeats,
    vehicleSummary: profile.vehicleSummary,
    vehicleColour: profile.vehicleColour,
    vehicleRegistration: profile.vehicleRegistration,
    verifiedWorkplace: profile.workplaceVerified,
  };
}

/** Worksite colleague directory (no exact addresses or coordinates). */
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`profiles:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many profile directory requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'profiles' },
    );
    return;
  }
  const me = await prisma.profile.findUnique({
    where: { userId: req.userId },
    include: { worksite: true },
  });
  if (!me) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const profiles = await prisma.profile.findMany({
    where: { worksiteId: me.worksiteId },
    include: { worksite: { select: { workplaceId: true } } },
    orderBy: { firstName: 'asc' },
  });

  res.json({
    count: profiles.length,
    note: 'Colleague profiles are worksite-scoped. Exact home addresses are never returned.',
    profiles: profiles.map(publicProfile),
  });
});

router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`profiles:${req.userId ?? 'unknown'}`, 30, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many profile directory requests. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'profiles' },
    );
    return;
  }
  const id = paramId(req, 'id');
  if (!id) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }

  const me = await prisma.profile.findUnique({ where: { userId: req.userId } });
  if (!me) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const profile = await prisma.profile.findFirst({
    where: { id, worksiteId: me.worksiteId },
    include: { worksite: { select: { workplaceId: true } } },
  });
  if (!profile) {
    res.status(404).json({ error: 'Colleague profile not found' });
    return;
  }

  res.json({
    note: 'Colleague profiles are worksite-scoped. Exact home addresses are never returned.',
    profile: publicProfile(profile),
  });
});

export default router;
