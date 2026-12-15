import {
  buildLocationSharePins,
  coarsenCoordinates,
  isLocationShareStale,
  LOCATION_SHARE_STALE_MS,
} from './journeyLocationShare';

describe('journeyLocationShare', () => {
  it('coarsens coordinates onto a privacy grid', () => {
    const berlin = coarsenCoordinates(52.5200123, 13.4049543);
    expect(berlin.approxLatitude).toBeCloseTo(52.52, 2);
    expect(berlin.approxLongitude).toBeCloseTo(13.405, 2);
    // Exact micro-precision must not survive.
    expect(String(berlin.approxLatitude)).not.toContain('0123');
  });

  it('marks shares stale after the privacy window', () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    const fresh = new Date(now.getTime() - 5 * 60 * 1000);
    const stale = new Date(now.getTime() - LOCATION_SHARE_STALE_MS - 1000);
    expect(isLocationShareStale(fresh, now)).toBe(false);
    expect(isLocationShareStale(stale, now)).toBe(true);
    expect(isLocationShareStale(null, now)).toBe(true);
  });

  it('builds peer pins for active journey shares only', () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    const pins = buildLocationSharePins({
      viewerProfileId: 'me',
      now,
      shares: [
        {
          profileId: 'me',
          firstName: 'Alex',
          initials: 'A',
          locationSharingEnabled: true,
          approxSharedLatitude: 52.52,
          approxSharedLongitude: 13.405,
          locationSharedAt: new Date(now.getTime() - 60_000),
        },
        {
          profileId: 'peer',
          firstName: 'Jordan',
          initials: 'J',
          locationSharingEnabled: true,
          approxSharedLatitude: 52.525,
          approxSharedLongitude: 13.41,
          locationSharedAt: new Date(now.getTime() - 120_000),
        },
        {
          profileId: 'off',
          firstName: 'Sam',
          initials: 'S',
          locationSharingEnabled: false,
          approxSharedLatitude: 52.53,
          approxSharedLongitude: 13.42,
          locationSharedAt: now,
        },
        {
          profileId: 'old',
          firstName: 'Taylor',
          initials: 'T',
          locationSharingEnabled: true,
          approxSharedLatitude: 52.54,
          approxSharedLongitude: 13.43,
          locationSharedAt: new Date(now.getTime() - LOCATION_SHARE_STALE_MS - 1000),
        },
      ],
    });
    expect(pins).toHaveLength(2);
    expect(pins.map((pin) => pin.profileId).sort()).toEqual(['me', 'peer']);
    expect(pins.find((pin) => pin.profileId === 'me')?.isMe).toBe(true);
  });
});
