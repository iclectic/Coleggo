import {
  findWorldCityById,
  haversineKm,
  nearestWorldCity,
  searchWorldCities,
  WORLD_CITY_CATALOG,
  WORLD_CITY_SEARCH_DEFAULT_LIMIT,
} from './worldCities';

describe('worldCities', () => {
  it('lists curated worldwide city centres', () => {
    expect(WORLD_CITY_CATALOG.length).toBeGreaterThanOrEqual(40);
    expect(WORLD_CITY_CATALOG.some((city) => city.id === 'de-berlin')).toBe(true);
    expect(WORLD_CITY_CATALOG.some((city) => city.id === 'gb-birmingham')).toBe(true);
  });

  it('searches by name or country', () => {
    const berlin = searchWorldCities({ query: 'berlin' });
    expect(berlin).toEqual([
      expect.objectContaining({ id: 'de-berlin', name: 'Berlin', countryCode: 'DE' }),
    ]);
    const germany = searchWorldCities({ countryCode: 'DE', limit: 10 });
    expect(germany.every((city) => city.countryCode === 'DE')).toBe(true);
    expect(germany.length).toBeGreaterThanOrEqual(3);
    expect(searchWorldCities({ query: 'zzzz-none' })).toEqual([]);
  });

  it('returns the full curated catalogue by default', () => {
    expect(WORLD_CITY_SEARCH_DEFAULT_LIMIT).toBeGreaterThanOrEqual(
      WORLD_CITY_CATALOG.length,
    );
    expect(searchWorldCities({}).length).toBe(WORLD_CITY_CATALOG.length);
  });

  it('resolves catalogue ids', () => {
    expect(findWorldCityById('de-berlin')?.name).toBe('Berlin');
    expect(findWorldCityById('not-a-city')).toBeNull();
  });

  it('picks the nearest city centre for device coordinates', () => {
    // Near Alexanderplatz, Berlin.
    const berlin = nearestWorldCity(52.52, 13.41);
    expect(berlin.id).toBe('de-berlin');
    expect(berlin.distanceKm).toBeLessThan(5);

    // Near Birmingham New Street.
    const birmingham = nearestWorldCity(52.48, -1.9);
    expect(birmingham.id).toBe('gb-birmingham');
  });

  it('computes haversine distance in kilometres', () => {
    const km = haversineKm(52.52, 13.405, 48.8566, 2.3522);
    expect(km).toBeGreaterThan(800);
    expect(km).toBeLessThan(1000);
  });
});
