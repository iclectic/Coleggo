import {
  findMeetingPlaceById,
  MEETING_PLACE_SEARCH_DEFAULT_LIMIT,
  MEETING_PLACE_SEARCH_MAX_LIMIT,
  resolveCircleMeetingPlace,
  searchMeetingPlaces,
  UK_MEETING_PLACE_CATALOG,
  WORLD_MEETING_PLACE_CATALOG,
} from './meetingPlaces';

describe('meetingPlaces', () => {
  it('lists curated UK public pickup landmarks', () => {
    expect(UK_MEETING_PLACE_CATALOG.length).toBeGreaterThanOrEqual(24);
    expect(searchMeetingPlaces({ region: 'GB' }).every((place) => place.region === 'GB')).toBe(
      true,
    );
    const localities = new Set(UK_MEETING_PLACE_CATALOG.map((place) => place.locality));
    expect(localities.size).toBeGreaterThanOrEqual(14);
  });

  it('includes worldwide landmarks and filters by city', () => {
    expect(WORLD_MEETING_PLACE_CATALOG.some((place) => place.cityId === 'de-berlin')).toBe(
      true,
    );
    const berlin = searchMeetingPlaces({ cityId: 'de-berlin', limit: 30 });
    expect(berlin.length).toBeGreaterThanOrEqual(5);
    expect(berlin.every((place) => place.cityId === 'de-berlin')).toBe(true);
    expect(berlin.every((place) => place.region === 'DE')).toBe(true);

    const london = searchMeetingPlaces({ cityId: 'gb-london', limit: 30 });
    expect(london.length).toBeGreaterThanOrEqual(5);

    const madrid = searchMeetingPlaces({ cityId: 'es-madrid' });
    expect(madrid.length).toBeGreaterThanOrEqual(2);
    expect(madrid.every((place) => place.region === 'ES')).toBe(true);

    const lagos = searchMeetingPlaces({ cityId: 'ng-lagos', limit: 30 });
    expect(lagos.length).toBeGreaterThanOrEqual(5);

    const topCities = [
      'de-berlin',
      'gb-london',
      'fr-paris',
      'us-new-york',
      'de-munich',
      'nl-amsterdam',
      'jp-tokyo',
      'au-sydney',
      'ng-lagos',
      'gb-manchester',
      'ie-dublin',
    ];
    for (const cityId of topCities) {
      expect(
        WORLD_MEETING_PLACE_CATALOG.filter((place) => place.cityId === cityId)
          .length,
      ).toBeGreaterThanOrEqual(5);
    }

    const coveredCityIds = new Set(
      WORLD_MEETING_PLACE_CATALOG.map((place) => place.cityId).filter(Boolean),
    );
    expect(coveredCityIds.size).toBeGreaterThanOrEqual(40);
  });

  it('filters by locality or label query', () => {
    const solihull = searchMeetingPlaces({ query: 'solihull', region: 'GB' });
    expect(solihull.some((place) => place.label.toLowerCase().includes('solihull'))).toBe(true);
    const glasgow = searchMeetingPlaces({ query: 'glasgow', region: 'GB' });
    expect(glasgow.some((place) => place.locality === 'Glasgow')).toBe(true);
    expect(searchMeetingPlaces({ query: 'zzzz-none', region: 'GB' })).toEqual([]);
  });

  it('returns denser city lists with a higher default limit', () => {
    expect(MEETING_PLACE_SEARCH_DEFAULT_LIMIT).toBeGreaterThanOrEqual(20);
    expect(MEETING_PLACE_SEARCH_MAX_LIMIT).toBeGreaterThanOrEqual(50);
    const berlinDefault = searchMeetingPlaces({ cityId: 'de-berlin' });
    expect(berlinDefault.length).toBeGreaterThanOrEqual(5);
    const birmingham = searchMeetingPlaces({ cityId: 'gb-birmingham' });
    expect(birmingham.length).toBeGreaterThanOrEqual(9);
    expect(
      searchMeetingPlaces({ cityId: 'de-berlin', limit: 2 }),
    ).toHaveLength(2);
    expect(
      searchMeetingPlaces({
        cityId: 'de-berlin',
        limit: MEETING_PLACE_SEARCH_MAX_LIMIT + 40,
      }).length,
    ).toBeLessThanOrEqual(MEETING_PLACE_SEARCH_MAX_LIMIT);
  });

  it('binds catalogue id to label and approximate public coordinates', () => {
    const place = findMeetingPlaceById('gb-sol-station');
    expect(place?.label.toLowerCase()).toContain('solihull');
    const resolved = resolveCircleMeetingPlace({ meetingPlaceId: 'gb-sol-station' });
    expect(resolved).toMatchObject({
      meetingPlaceId: 'gb-sol-station',
      meetingPointLabel: place?.label,
      meetingPlaceApproxLatitude: place?.approxLatitude,
      meetingPlaceApproxLongitude: place?.approxLongitude,
    });
  });

  it('rejects unknown catalogue ids', () => {
    expect(resolveCircleMeetingPlace({ meetingPlaceId: 'gb-not-real' })).toEqual({
      error: 'Unknown meeting-place catalogue id.',
    });
  });
});
