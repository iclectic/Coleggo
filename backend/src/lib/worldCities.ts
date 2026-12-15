export type WorldCity = {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  latitude: number;
  longitude: number;
  /** IANA timezone for local commute windows. */
  timeZone: string;
};

/**
 * Curated worldwide cities for map framing and city-scoped meeting places.
 * Exact home addresses are never stored here; coordinates are city centres only.
 */
export const WORLD_CITY_CATALOG: WorldCity[] = [
  {
    id: 'gb-birmingham',
    name: 'Birmingham',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 52.4862,
    longitude: -1.8904,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-london',
    name: 'London',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 51.5074,
    longitude: -0.1278,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-manchester',
    name: 'Manchester',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 53.4808,
    longitude: -2.2426,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-edinburgh',
    name: 'Edinburgh',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 55.9533,
    longitude: -3.1883,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-glasgow',
    name: 'Glasgow',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 55.8642,
    longitude: -4.2518,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-leeds',
    name: 'Leeds',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 53.8008,
    longitude: -1.5491,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-bristol',
    name: 'Bristol',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 51.4545,
    longitude: -2.5879,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-cardiff',
    name: 'Cardiff',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 51.4816,
    longitude: -3.1791,
    timeZone: 'Europe/London',
  },
  {
    id: 'gb-belfast',
    name: 'Belfast',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 54.5973,
    longitude: -5.9301,
    timeZone: 'Europe/London',
  },
  {
    id: 'ie-dublin',
    name: 'Dublin',
    countryCode: 'IE',
    countryName: 'Ireland',
    latitude: 53.3498,
    longitude: -6.2603,
    timeZone: 'Europe/Dublin',
  },
  {
    id: 'de-berlin',
    name: 'Berlin',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 52.52,
    longitude: 13.405,
    timeZone: 'Europe/Berlin',
  },
  {
    id: 'de-munich',
    name: 'Munich',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 48.1351,
    longitude: 11.582,
    timeZone: 'Europe/Berlin',
  },
  {
    id: 'de-hamburg',
    name: 'Hamburg',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 53.5511,
    longitude: 9.9937,
    timeZone: 'Europe/Berlin',
  },
  {
    id: 'de-frankfurt',
    name: 'Frankfurt',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 50.1109,
    longitude: 8.6821,
    timeZone: 'Europe/Berlin',
  },
  {
    id: 'fr-paris',
    name: 'Paris',
    countryCode: 'FR',
    countryName: 'France',
    latitude: 48.8566,
    longitude: 2.3522,
    timeZone: 'Europe/Paris',
  },
  {
    id: 'fr-lyon',
    name: 'Lyon',
    countryCode: 'FR',
    countryName: 'France',
    latitude: 45.764,
    longitude: 4.8357,
    timeZone: 'Europe/Paris',
  },
  {
    id: 'nl-amsterdam',
    name: 'Amsterdam',
    countryCode: 'NL',
    countryName: 'Netherlands',
    latitude: 52.3676,
    longitude: 4.9041,
    timeZone: 'Europe/Amsterdam',
  },
  {
    id: 'be-brussels',
    name: 'Brussels',
    countryCode: 'BE',
    countryName: 'Belgium',
    latitude: 50.8503,
    longitude: 4.3517,
    timeZone: 'Europe/Brussels',
  },
  {
    id: 'es-madrid',
    name: 'Madrid',
    countryCode: 'ES',
    countryName: 'Spain',
    latitude: 40.4168,
    longitude: -3.7038,
    timeZone: 'Europe/Madrid',
  },
  {
    id: 'es-barcelona',
    name: 'Barcelona',
    countryCode: 'ES',
    countryName: 'Spain',
    latitude: 41.3874,
    longitude: 2.1686,
    timeZone: 'Europe/Madrid',
  },
  {
    id: 'it-rome',
    name: 'Rome',
    countryCode: 'IT',
    countryName: 'Italy',
    latitude: 41.9028,
    longitude: 12.4964,
    timeZone: 'Europe/Rome',
  },
  {
    id: 'it-milan',
    name: 'Milan',
    countryCode: 'IT',
    countryName: 'Italy',
    latitude: 45.4642,
    longitude: 9.19,
    timeZone: 'Europe/Rome',
  },
  {
    id: 'pl-warsaw',
    name: 'Warsaw',
    countryCode: 'PL',
    countryName: 'Poland',
    latitude: 52.2297,
    longitude: 21.0122,
    timeZone: 'Europe/Warsaw',
  },
  {
    id: 'cz-prague',
    name: 'Prague',
    countryCode: 'CZ',
    countryName: 'Czechia',
    latitude: 50.0755,
    longitude: 14.4378,
    timeZone: 'Europe/Prague',
  },
  {
    id: 'at-vienna',
    name: 'Vienna',
    countryCode: 'AT',
    countryName: 'Austria',
    latitude: 48.2082,
    longitude: 16.3738,
    timeZone: 'Europe/Vienna',
  },
  {
    id: 'se-stockholm',
    name: 'Stockholm',
    countryCode: 'SE',
    countryName: 'Sweden',
    latitude: 59.3293,
    longitude: 18.0686,
    timeZone: 'Europe/Stockholm',
  },
  {
    id: 'dk-copenhagen',
    name: 'Copenhagen',
    countryCode: 'DK',
    countryName: 'Denmark',
    latitude: 55.6761,
    longitude: 12.5683,
    timeZone: 'Europe/Copenhagen',
  },
  {
    id: 'us-new-york',
    name: 'New York',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 40.7128,
    longitude: -74.006,
    timeZone: 'America/New_York',
  },
  {
    id: 'us-chicago',
    name: 'Chicago',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 41.8781,
    longitude: -87.6298,
    timeZone: 'America/Chicago',
  },
  {
    id: 'us-san-francisco',
    name: 'San Francisco',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 37.7749,
    longitude: -122.4194,
    timeZone: 'America/Los_Angeles',
  },
  {
    id: 'us-los-angeles',
    name: 'Los Angeles',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 34.0522,
    longitude: -118.2437,
    timeZone: 'America/Los_Angeles',
  },
  {
    id: 'ca-toronto',
    name: 'Toronto',
    countryCode: 'CA',
    countryName: 'Canada',
    latitude: 43.6532,
    longitude: -79.3832,
    timeZone: 'America/Toronto',
  },
  {
    id: 'ca-vancouver',
    name: 'Vancouver',
    countryCode: 'CA',
    countryName: 'Canada',
    latitude: 49.2827,
    longitude: -123.1207,
    timeZone: 'America/Vancouver',
  },
  {
    id: 'au-sydney',
    name: 'Sydney',
    countryCode: 'AU',
    countryName: 'Australia',
    latitude: -33.8688,
    longitude: 151.2093,
    timeZone: 'Australia/Sydney',
  },
  {
    id: 'au-melbourne',
    name: 'Melbourne',
    countryCode: 'AU',
    countryName: 'Australia',
    latitude: -37.8136,
    longitude: 144.9631,
    timeZone: 'Australia/Melbourne',
  },
  {
    id: 'jp-tokyo',
    name: 'Tokyo',
    countryCode: 'JP',
    countryName: 'Japan',
    latitude: 35.6762,
    longitude: 139.6503,
    timeZone: 'Asia/Tokyo',
  },
  {
    id: 'sg-singapore',
    name: 'Singapore',
    countryCode: 'SG',
    countryName: 'Singapore',
    latitude: 1.3521,
    longitude: 103.8198,
    timeZone: 'Asia/Singapore',
  },
  {
    id: 'hk-hong-kong',
    name: 'Hong Kong',
    countryCode: 'HK',
    countryName: 'Hong Kong',
    latitude: 22.3193,
    longitude: 114.1694,
    timeZone: 'Asia/Hong_Kong',
  },
  {
    id: 'ae-dubai',
    name: 'Dubai',
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    latitude: 25.2048,
    longitude: 55.2708,
    timeZone: 'Asia/Dubai',
  },
  {
    id: 'in-mumbai',
    name: 'Mumbai',
    countryCode: 'IN',
    countryName: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timeZone: 'Asia/Kolkata',
  },
  {
    id: 'in-delhi',
    name: 'Delhi',
    countryCode: 'IN',
    countryName: 'India',
    latitude: 28.7041,
    longitude: 77.1025,
    timeZone: 'Asia/Kolkata',
  },
  {
    id: 'ng-lagos',
    name: 'Lagos',
    countryCode: 'NG',
    countryName: 'Nigeria',
    latitude: 6.5244,
    longitude: 3.3792,
    timeZone: 'Africa/Lagos',
  },
  {
    id: 'ke-nairobi',
    name: 'Nairobi',
    countryCode: 'KE',
    countryName: 'Kenya',
    latitude: -1.2921,
    longitude: 36.8219,
    timeZone: 'Africa/Nairobi',
  },
  {
    id: 'za-johannesburg',
    name: 'Johannesburg',
    countryCode: 'ZA',
    countryName: 'South Africa',
    latitude: -26.2041,
    longitude: 28.0473,
    timeZone: 'Africa/Johannesburg',
  },
  {
    id: 'br-sao-paulo',
    name: 'São Paulo',
    countryCode: 'BR',
    countryName: 'Brazil',
    latitude: -23.5505,
    longitude: -46.6333,
    timeZone: 'America/Sao_Paulo',
  },
  {
    id: 'mx-mexico-city',
    name: 'Mexico City',
    countryCode: 'MX',
    countryName: 'Mexico',
    latitude: 19.4326,
    longitude: -99.1332,
    timeZone: 'America/Mexico_City',
  },
];

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance in kilometres between two WGS84 points. */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function findWorldCityById(id: string): WorldCity | null {
  const needle = id.trim().toLowerCase();
  if (!needle) return null;
  return WORLD_CITY_CATALOG.find((city) => city.id === needle) ?? null;
}

/** Default page size for curated world-city search. */
export const WORLD_CITY_SEARCH_DEFAULT_LIMIT = 50;
/** Hard cap for world-city search results. */
export const WORLD_CITY_SEARCH_MAX_LIMIT = 80;

export function searchWorldCities(options: {
  query?: string;
  countryCode?: string;
  limit?: number;
}): WorldCity[] {
  const query = (options.query ?? '').trim().toLowerCase();
  const country = (options.countryCode ?? '').trim().toUpperCase();
  const limit = Math.min(
    Math.max(options.limit ?? WORLD_CITY_SEARCH_DEFAULT_LIMIT, 1),
    WORLD_CITY_SEARCH_MAX_LIMIT,
  );
  let catalog = WORLD_CITY_CATALOG;
  if (country) {
    catalog = catalog.filter((city) => city.countryCode === country);
  }
  if (!query) {
    return [...catalog]
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, limit);
  }
  return catalog
    .filter(
      (city) =>
        city.name.toLowerCase().includes(query)
        || city.countryName.toLowerCase().includes(query)
        || city.countryCode.toLowerCase().includes(query)
        || city.id.includes(query),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, limit);
}

/**
 * Nearest curated city centre to a device coordinate.
 * Used to frame maps when the user is abroad (e.g. Berlin), not for home tracking.
 */
export function nearestWorldCity(
  latitude: number,
  longitude: number,
): WorldCity & { distanceKm: number } {
  let best = WORLD_CITY_CATALOG[0]!;
  let bestDistance = haversineKm(
    latitude,
    longitude,
    best.latitude,
    best.longitude,
  );
  for (const city of WORLD_CITY_CATALOG.slice(1)) {
    const distance = haversineKm(latitude, longitude, city.latitude, city.longitude);
    if (distance < bestDistance) {
      best = city;
      bestDistance = distance;
    }
  }
  return { ...best, distanceKm: Math.round(bestDistance * 10) / 10 };
}
