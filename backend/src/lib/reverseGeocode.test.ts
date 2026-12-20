import {
  fallbackResolvedPlace,
  parseNominatimReverse,
  placeDisplayLabel,
  resolvePlaceFromCoordinates,
} from './reverseGeocode';

describe('reverseGeocode', () => {
  it('builds a town, city and country label from Nominatim', () => {
    const place = parseNominatimReverse(
      {
        address: {
          suburb: 'Solihull',
          city: 'Birmingham',
          country: 'United Kingdom',
          country_code: 'gb',
        },
      },
      52.4118,
      -1.7776,
    );
    expect(place).toEqual(
      expect.objectContaining({
        id: 'place-gb-solihull',
        town: 'Solihull',
        name: 'Birmingham',
        countryCode: 'GB',
        countryName: 'United Kingdom',
        landmarkCityId: 'gb-birmingham',
        displayLabel: 'Solihull, Birmingham, United Kingdom',
      }),
    );
  });

  it('names a place outside the curated catalogue', () => {
    const place = parseNominatimReverse(
      {
        address: {
          city: 'Accra',
          country: 'Ghana',
          country_code: 'gh',
        },
      },
      5.6037,
      -0.187,
    );
    expect(place?.name).toBe('Accra');
    expect(place?.countryName).toBe('Ghana');
    expect(place?.landmarkCityId).toBeNull();
    expect(place?.displayLabel).toBe('Accra, Ghana');
  });

  it('keeps an uncatalogued fix on the device instead of a distant city', () => {
    const place = fallbackResolvedPlace(5.6037, -0.187);
    expect(place.id).toBe('device-local');
    expect(place.name).toBe('Your location');
    expect(place.latitude).toBe(5.6037);
    expect(place.landmarkCityId).toBeNull();
  });

  it('falls back to a nearby curated city when lookup fails', async () => {
    const place = await resolvePlaceFromCoordinates(52.52, 13.405, async () => ({
      ok: false,
      json: async () => ({}),
    }));
    expect(place.id).toBe('de-berlin');
    expect(place.landmarkCityId).toBe('de-berlin');
    expect(placeDisplayLabel(place)).toBe('Berlin, Germany');
  });
});
