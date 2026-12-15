import { Router } from 'express';
import { searchMeetingPlaces } from '../lib/meetingPlaces';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/**
 * Curated public pickup landmarks for the UK pilot.
 * Live Google/Mapbox place search stays deferred; this is an in-repo catalog only.
 */
router.get('/meeting', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`meeting-places:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many meeting-place searches. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'meeting-places' },
    );
    return;
  }

  const query = typeof req.query.q === 'string' ? req.query.q : undefined;
  const region = typeof req.query.region === 'string' ? req.query.region : 'GB';
  const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
  const limit = Number.isFinite(limitRaw) ? limitRaw : undefined;

  res.json({
    note:
      'Curated UK public pickup landmarks only. Exact home addresses are never suggested. Live map provider search is deferred.',
    region: region.toUpperCase() === 'GB' ? 'GB' : region.toUpperCase(),
    places: searchMeetingPlaces({ query, region, limit }),
  });
});

export default router;
