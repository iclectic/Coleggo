import { searchMeetingPlaces, UK_MEETING_PLACE_CATALOG } from './meetingPlaces';

describe('meetingPlaces', () => {
  it('lists curated UK public pickup landmarks', () => {
    expect(UK_MEETING_PLACE_CATALOG.length).toBeGreaterThanOrEqual(10);
    expect(searchMeetingPlaces({ region: 'GB' }).every((place) => place.region === 'GB')).toBe(
      true,
    );
  });

  it('filters by locality or label query', () => {
    const solihull = searchMeetingPlaces({ query: 'solihull', region: 'GB' });
    expect(solihull.some((place) => place.label.toLowerCase().includes('solihull'))).toBe(true);
    expect(searchMeetingPlaces({ query: 'zzzz-none', region: 'GB' })).toEqual([]);
  });
});
