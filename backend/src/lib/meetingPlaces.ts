export type MeetingPlaceSuggestion = {
  id: string;
  label: string;
  locality: string;
  /** Approximate public landmark only; never a home address. */
  approxLatitude: number;
  approxLongitude: number;
  region: 'GB';
};

/**
 * Curated UK public pickup landmarks for the pilot.
 * Live Google/Mapbox place search stays deferred until credentials are validated.
 */
export const UK_MEETING_PLACE_CATALOG: MeetingPlaceSuggestion[] = [
  {
    id: 'gb-bhm-new-st',
    label: 'Birmingham New Street station forecourt',
    locality: 'Birmingham',
    approxLatitude: 52.4778,
    approxLongitude: -1.8986,
    region: 'GB',
  },
  {
    id: 'gb-bhm-moor-st',
    label: 'Birmingham Moor Street station entrance',
    locality: 'Birmingham',
    approxLatitude: 52.4791,
    approxLongitude: -1.8925,
    region: 'GB',
  },
  {
    id: 'gb-sol-station',
    label: 'Solihull station entrance',
    locality: 'Solihull',
    approxLatitude: 52.4144,
    approxLongitude: -1.7559,
    region: 'GB',
  },
  {
    id: 'gb-selly-oak-station',
    label: 'Selly Oak station car park entrance',
    locality: 'Birmingham',
    approxLatitude: 52.4471,
    approxLongitude: -1.9358,
    region: 'GB',
  },
  {
    id: 'gb-kings-heath',
    label: 'Kings Heath High Street public car park',
    locality: 'Birmingham',
    approxLatitude: 52.4365,
    approxLongitude: -1.8932,
    region: 'GB',
  },
  {
    id: 'gb-moseley',
    label: 'Moseley village green edge',
    locality: 'Birmingham',
    approxLatitude: 52.4466,
    approxLongitude: -1.8878,
    region: 'GB',
  },
  {
    id: 'gb-harborne',
    label: 'Harborne High Street library forecourt',
    locality: 'Birmingham',
    approxLatitude: 52.4597,
    approxLongitude: -1.9436,
    region: 'GB',
  },
  {
    id: 'gb-sutton',
    label: 'Sutton Coldfield station forecourt',
    locality: 'Sutton Coldfield',
    approxLatitude: 52.5647,
    approxLongitude: -1.8249,
    region: 'GB',
  },
  {
    id: 'gb-man-picc',
    label: 'Manchester Piccadilly station taxi rank side',
    locality: 'Manchester',
    approxLatitude: 53.4774,
    approxLongitude: -2.2309,
    region: 'GB',
  },
  {
    id: 'gb-lon-euston',
    label: 'London Euston station plaza',
    locality: 'London',
    approxLatitude: 51.5282,
    approxLongitude: -0.1337,
    region: 'GB',
  },
  {
    id: 'gb-lon-london-bridge',
    label: 'London Bridge station Tooley Street entrance',
    locality: 'London',
    approxLatitude: 51.5054,
    approxLongitude: -0.0865,
    region: 'GB',
  },
  {
    id: 'gb-edi-wavy',
    label: 'Edinburgh Waverley station Market Street exit',
    locality: 'Edinburgh',
    approxLatitude: 55.952,
    approxLongitude: -3.1899,
    region: 'GB',
  },
];

export function searchMeetingPlaces(options: {
  query?: string;
  region?: string;
  limit?: number;
}): MeetingPlaceSuggestion[] {
  const region = (options.region ?? 'GB').toUpperCase();
  const query = (options.query ?? '').trim().toLowerCase();
  const limit = Math.min(Math.max(options.limit ?? 8, 1), 20);
  const catalog = UK_MEETING_PLACE_CATALOG.filter((place) => place.region === region);
  if (!query) {
    return catalog.slice(0, limit);
  }
  return catalog
    .filter((place) =>
      place.label.toLowerCase().includes(query)
      || place.locality.toLowerCase().includes(query),
    )
    .slice(0, limit);
}

export function findMeetingPlaceById(id: string): MeetingPlaceSuggestion | null {
  const needle = id.trim();
  if (!needle) return null;
  return UK_MEETING_PLACE_CATALOG.find((place) => place.id === needle) ?? null;
}

export function findMeetingPlaceByLabel(label: string): MeetingPlaceSuggestion | null {
  const needle = label.trim().toLowerCase();
  if (!needle) return null;
  return (
    UK_MEETING_PLACE_CATALOG.find((place) => place.label.toLowerCase() === needle) ?? null
  );
}

/** Resolve Circle meeting-point fields from catalogue id and/or free-text label. */
export function resolveCircleMeetingPlace(input: {
  meetingPlaceId?: string | null;
  meetingPointLabel?: string | null;
}): {
  meetingPointLabel: string | null;
  meetingPlaceId: string | null;
  meetingPlaceApproxLatitude: number | null;
  meetingPlaceApproxLongitude: number | null;
} | { error: string } {
  if (input.meetingPlaceId !== undefined && input.meetingPlaceId !== null) {
    const place = findMeetingPlaceById(input.meetingPlaceId);
    if (!place) {
      return { error: 'Unknown meeting-place catalogue id.' };
    }
    return {
      meetingPointLabel: place.label,
      meetingPlaceId: place.id,
      meetingPlaceApproxLatitude: place.approxLatitude,
      meetingPlaceApproxLongitude: place.approxLongitude,
    };
  }

  if (input.meetingPlaceId === null) {
    const label = input.meetingPointLabel?.trim() || null;
    if (!label) {
      return {
        meetingPointLabel: null,
        meetingPlaceId: null,
        meetingPlaceApproxLatitude: null,
        meetingPlaceApproxLongitude: null,
      };
    }
    const matched = findMeetingPlaceByLabel(label);
    return {
      meetingPointLabel: label,
      meetingPlaceId: matched?.id ?? null,
      meetingPlaceApproxLatitude: matched?.approxLatitude ?? null,
      meetingPlaceApproxLongitude: matched?.approxLongitude ?? null,
    };
  }

  if (input.meetingPointLabel !== undefined) {
    const label = input.meetingPointLabel?.trim() || null;
    if (!label) {
      return {
        meetingPointLabel: null,
        meetingPlaceId: null,
        meetingPlaceApproxLatitude: null,
        meetingPlaceApproxLongitude: null,
      };
    }
    const matched = findMeetingPlaceByLabel(label);
    return {
      meetingPointLabel: label,
      meetingPlaceId: matched?.id ?? null,
      meetingPlaceApproxLatitude: matched?.approxLatitude ?? null,
      meetingPlaceApproxLongitude: matched?.approxLongitude ?? null,
    };
  }

  return { error: 'No meeting-point update provided.' };
}
