import { buildPickupMapsUrl, buildWorksiteMapsUrl } from './tripSummaryMaps';

describe('tripSummaryMaps', () => {
  it('builds a pickup Maps URL for a public landmark pin', () => {
    expect(
      buildPickupMapsUrl({
        latitude: 52.4144,
        longitude: -1.7559,
        label: 'Solihull station entrance',
      }),
    ).toBe(
      'https://www.google.com/maps/search/?api=1&query=Solihull%20station%20entrance%4052.4144%2C-1.7559',
    );
  });

  it('builds a worksite Maps URL from approx coordinates when present', () => {
    expect(
      buildWorksiteMapsUrl({
        worksiteName: 'Riverside Gate',
        workplaceName: 'Green Corridor',
        latitude: 52.4862,
        longitude: -1.8904,
      }),
    ).toBe(
      'https://www.google.com/maps/search/?api=1&query=Riverside%20Gate%4052.4862%2C-1.8904',
    );
  });

  it('falls back to text search without claiming live GPS', () => {
    expect(
      buildWorksiteMapsUrl({
        worksiteName: 'Riverside Gate',
        workplaceName: 'Green Corridor',
      }),
    ).toBe(
      'https://www.google.com/maps/search/?api=1&query=Riverside%20Gate%2C%20Green%20Corridor',
    );
  });
});
