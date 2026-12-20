import { Router } from 'express';
import { searchMeetingPlaces } from '../lib/meetingPlaces';
import { resolvePlaceFromCoordinates } from '../lib/reverseGeocode';
import {
  findWorldCityById,
  nearestWorldCity,
  searchWorldCities,
} from '../lib/worldCities';
import { checkRateLimit, respondRateLimited } from '../lib/rateLimit';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();

/**
 * Curated worldwide cities for map framing.
 * Device coordinates are used only to pick the nearest city centre, never stored as home GPS.
 */
router.get('/cities', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`world-cities:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many city searches. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'world-cities' },
    );
    return;
  }

  const query = typeof req.query.q === 'string' ? req.query.q : undefined;
  const countryCode =
    typeof req.query.country === 'string' ? req.query.country : undefined;
  const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
  const limit = Number.isFinite(limitRaw) ? limitRaw : undefined;

  res.json({
    note:
      'Curated worldwide city centres for map framing. Exact home addresses are never suggested. Live colleague pins stay opt-in and deferred.',
    cities: searchWorldCities({ query, countryCode, limit }),
  });
});

/**
 * Resolve the nearest curated city centre from approximate device coordinates.
 */
router.get('/cities/nearest', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`world-cities:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many city searches. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'world-cities' },
    );
    return;
  }

  const latRaw = typeof req.query.lat === 'string' ? Number(req.query.lat) : NaN;
  const lngRaw = typeof req.query.lng === 'string' ? Number(req.query.lng) : NaN;
  if (!Number.isFinite(latRaw) || !Number.isFinite(lngRaw)) {
    res.status(400).json({ error: 'lat and lng query parameters are required.' });
    return;
  }
  if (latRaw < -90 || latRaw > 90 || lngRaw < -180 || lngRaw > 180) {
    res.status(400).json({ error: 'lat and lng must be valid WGS84 coordinates.' });
    return;
  }

  const city = nearestWorldCity(latRaw, lngRaw);
  res.json({
    note:
      'Nearest curated city centre only. Coordinates are not stored as a home location.',
    city,
  });
});

/**
 * Resolve town, city and country from approximate device coordinates.
 * Works worldwide; coordinates are not stored as a home location.
 */
router.get('/reverse', requireAuth, async (req: AuthRequest, res) => {
  const rate = checkRateLimit(`world-cities:${req.userId ?? 'unknown'}`, 60, 60_000);
  if (!rate.allowed) {
    await respondRateLimited(
      res,
      rate,
      'Too many place lookups. Try again shortly.',
      { actorUserId: req.userId ?? null, keyPrefix: 'world-cities' },
    );
    return;
  }

  const latRaw = typeof req.query.lat === 'string' ? Number(req.query.lat) : NaN;
  const lngRaw = typeof req.query.lng === 'string' ? Number(req.query.lng) : NaN;
  if (!Number.isFinite(latRaw) || !Number.isFinite(lngRaw)) {
    res.status(400).json({ error: 'lat and lng query parameters are required.' });
    return;
  }
  if (latRaw < -90 || latRaw > 90 || lngRaw < -180 || lngRaw > 180) {
    res.status(400).json({ error: 'lat and lng must be valid WGS84 coordinates.' });
    return;
  }

  const place = await resolvePlaceFromCoordinates(latRaw, lngRaw);
  res.json({
    note:
      'Town, city and country for map framing. Coordinates are not stored as a home location.',
    place,
  });
});

/**
 * Curated public pickup landmarks worldwide (city- or country-scoped).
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
  const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
  const regionRaw = typeof req.query.region === 'string' ? req.query.region : undefined;
  const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
  const limit = Number.isFinite(limitRaw) ? limitRaw : undefined;

  let region = regionRaw?.toUpperCase();
  const scopedCityId = cityId?.trim().toLowerCase() || '';
  if (scopedCityId) {
    const city = findWorldCityById(scopedCityId);
    if (city) {
      region = city.countryCode;
    }
  }

  res.json({
    note:
      'Curated public pickup landmarks only. Exact home addresses are never suggested. Live map provider search is deferred.',
    region: region || null,
    cityId: scopedCityId || null,
    places: searchMeetingPlaces({
      query,
      region: region || undefined,
      cityId: scopedCityId || undefined,
      limit,
    }),
  });
});

export default router;
