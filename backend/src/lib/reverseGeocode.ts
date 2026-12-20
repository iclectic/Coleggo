import { nearestWorldCity, type WorldCity } from './worldCities';

/** Distance within which a curated city can supply public pickup landmarks. */
export const LANDMARK_CITY_MAX_KM = 80;

export type ResolvedPlace = WorldCity & {
  town: string | null;
  landmarkCityId: string | null;
  displayLabel: string;
};

type NominatimAddress = {
  suburb?: string;
  hamlet?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state?: string;
  country?: string;
  country_code?: string;
};

type NominatimReverseResponse = {
  address?: NominatimAddress;
  error?: string;
};

function clean(value: string | undefined): string {
  return (value ?? '').trim();
}

function slug(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function uniqueParts(parts: Array<string | null | undefined>): string[] {
  const out: string[] = [];
  for (const part of parts) {
    const text = clean(part ?? '');
    if (!text) continue;
    if (out.some((item) => item.toLowerCase() === text.toLowerCase())) continue;
    out.push(text);
  }
  return out;
}

export function placeDisplayLabel(place: {
  town?: string | null;
  name: string;
  countryName: string;
}): string {
  const parts = uniqueParts([place.town, place.name, place.countryName]);
  return parts.length > 0 ? parts.join(', ') : 'Your location';
}

function landmarkCityFor(latitude: number, longitude: number): {
  city: WorldCity & { distanceKm: number };
  landmarkCityId: string | null;
} {
  const city = nearestWorldCity(latitude, longitude);
  return {
    city,
    landmarkCityId: city.distanceKm <= LANDMARK_CITY_MAX_KM ? city.id : null,
  };
}

/** Offline or lookup-failure framing that stays on the device coordinates. */
export function fallbackResolvedPlace(
  latitude: number,
  longitude: number,
): ResolvedPlace {
  const { city, landmarkCityId } = landmarkCityFor(latitude, longitude);
  if (landmarkCityId) {
    const place: ResolvedPlace = {
      id: city.id,
      name: city.name,
      town: null,
      countryCode: city.countryCode,
      countryName: city.countryName,
      latitude,
      longitude,
      timeZone: city.timeZone,
      landmarkCityId,
      displayLabel: '',
    };
    return { ...place, displayLabel: placeDisplayLabel(place) };
  }
  const place: ResolvedPlace = {
    id: 'device-local',
    name: 'Your location',
    town: null,
    countryCode: '',
    countryName: '',
    latitude,
    longitude,
    timeZone: city.timeZone || 'UTC',
    landmarkCityId: null,
    displayLabel: '',
  };
  return { ...place, displayLabel: placeDisplayLabel(place) };
}

/** Parse a Nominatim reverse-geocode payload into a town, city and country. */
export function parseNominatimReverse(
  payload: unknown,
  latitude: number,
  longitude: number,
): ResolvedPlace | null {
  if (!payload || typeof payload !== 'object') return null;
  const body = payload as NominatimReverseResponse;
  if (body.error || !body.address) return null;

  const address = body.address;
  const cityName =
    clean(address.city)
    || clean(address.town)
    || clean(address.village)
    || clean(address.municipality)
    || clean(address.county)
    || clean(address.state);
  const townCandidate =
    clean(address.suburb)
    || clean(address.hamlet)
    || clean(address.village)
    || clean(address.town);
  const town =
    townCandidate && cityName && townCandidate.toLowerCase() !== cityName.toLowerCase()
      ? townCandidate
      : null;
  const countryName = clean(address.country);
  const countryCode = clean(address.country_code).toUpperCase();
  if (!cityName && !town && !countryName) return null;

  const { city, landmarkCityId } = landmarkCityFor(latitude, longitude);
  const name = cityName || town || 'Your location';
  const idStem = slug(town || name) || 'local';
  const idCountry = countryCode ? countryCode.toLowerCase() : 'xx';
  const place: ResolvedPlace = {
    id: `place-${idCountry}-${idStem}`,
    name,
    town,
    countryCode,
    countryName,
    latitude,
    longitude,
    timeZone: city.timeZone || 'UTC',
    landmarkCityId,
    displayLabel: '',
  };
  return { ...place, displayLabel: placeDisplayLabel(place) };
}

export type ReverseGeocodeFetch = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

/**
 * Resolve town, city and country from approximate coordinates.
 * Coordinates are used for the lookup only and are never stored.
 */
export async function resolvePlaceFromCoordinates(
  latitude: number,
  longitude: number,
  fetchImpl: ReverseGeocodeFetch = fetch,
): Promise<ResolvedPlace> {
  const fallback = fallbackResolvedPlace(latitude, longitude);
  const url =
    'https://nominatim.openstreetmap.org/reverse'
    + `?lat=${encodeURIComponent(String(latitude))}`
    + `&lon=${encodeURIComponent(String(longitude))}`
    + '&format=jsonv2&addressdetails=1&zoom=14';
  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Coleggo/1.0 (workplace commute maps; github.com/iclectic/Coleggo)',
      },
    });
    if (!response.ok) return fallback;
    const parsed = parseNominatimReverse(await response.json(), latitude, longitude);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}