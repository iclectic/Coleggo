/** Approximate peer location during an active journey only (not continuous home GPS). */

/** Default privacy grid (~500 m at mid latitudes). */
export const LOCATION_SHARE_GRID_DEGREES = 0.005;

/** Shares older than this are treated as stale and hidden from peers. */
export const LOCATION_SHARE_STALE_MS = 30 * 60 * 1000;

export type LocationSharePin = {
  profileId: string;
  firstName: string;
  initials: string;
  approxLatitude: number;
  approxLongitude: number;
  sharedAt: string;
  isMe: boolean;
  stale: boolean;
};

/**
 * Coarsen WGS84 coordinates to a privacy grid so peers never receive exact GPS.
 */
export function coarsenCoordinates(
  latitude: number,
  longitude: number,
  gridDegrees = LOCATION_SHARE_GRID_DEGREES,
): { approxLatitude: number; approxLongitude: number } {
  const snap = (value: number) => Math.round(value / gridDegrees) * gridDegrees;
  return {
    approxLatitude: Number(snap(latitude).toFixed(5)),
    approxLongitude: Number(snap(longitude).toFixed(5)),
  };
}

export function isLocationShareStale(
  sharedAt: Date | string | null | undefined,
  now = new Date(),
  staleMs = LOCATION_SHARE_STALE_MS,
): boolean {
  if (!sharedAt) return true;
  const at = typeof sharedAt === 'string' ? new Date(sharedAt) : sharedAt;
  if (Number.isNaN(at.getTime())) return true;
  return now.getTime() - at.getTime() > staleMs;
}

export function buildLocationSharePins(input: {
  viewerProfileId: string;
  now?: Date;
  shares: Array<{
    profileId: string;
    firstName: string;
    initials: string;
    locationSharingEnabled: boolean;
    approxSharedLatitude: number | null;
    approxSharedLongitude: number | null;
    locationSharedAt: Date | string | null;
  }>;
}): LocationSharePin[] {
  const now = input.now ?? new Date();
  return input.shares
    .filter(
      (share) =>
        share.locationSharingEnabled
        && share.approxSharedLatitude != null
        && share.approxSharedLongitude != null
        && share.locationSharedAt != null
        && !isLocationShareStale(share.locationSharedAt, now),
    )
    .map((share) => ({
      profileId: share.profileId,
      firstName: share.firstName,
      initials: share.initials,
      approxLatitude: share.approxSharedLatitude!,
      approxLongitude: share.approxSharedLongitude!,
      sharedAt:
        typeof share.locationSharedAt === 'string'
          ? share.locationSharedAt
          : share.locationSharedAt!.toISOString(),
      isMe: share.profileId === input.viewerProfileId,
      stale: false,
    }))
    .sort((a, b) => a.firstName.localeCompare(b.firstName));
}
