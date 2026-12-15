export type MeetingPlaceSuggestion = {
  id: string;
  label: string;
  locality: string;
  /** Approximate public landmark only; never a home address. */
  approxLatitude: number;
  approxLongitude: number;
  /** ISO 3166-1 alpha-2 country code. */
  region: string;
  /** Optional link to WORLD_CITY_CATALOG for city-scoped search. */
  cityId?: string;
};

/**
 * Curated public pickup landmarks worldwide (started as UK pilot, now multi-city).
 * Live Google/Mapbox place search stays deferred until credentials are validated.
 */
export const WORLD_MEETING_PLACE_CATALOG: MeetingPlaceSuggestion[] = [
  {
    id: 'gb-bhm-new-st',
    label: 'Birmingham New Street station forecourt',
    locality: 'Birmingham',
    approxLatitude: 52.4778,
    approxLongitude: -1.8986,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-bhm-moor-st',
    label: 'Birmingham Moor Street station entrance',
    locality: 'Birmingham',
    approxLatitude: 52.4791,
    approxLongitude: -1.8925,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-sol-station',
    label: 'Solihull station entrance',
    locality: 'Solihull',
    approxLatitude: 52.4144,
    approxLongitude: -1.7559,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-selly-oak-station',
    label: 'Selly Oak station car park entrance',
    locality: 'Birmingham',
    approxLatitude: 52.4471,
    approxLongitude: -1.9358,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-kings-heath',
    label: 'Kings Heath High Street public car park',
    locality: 'Birmingham',
    approxLatitude: 52.4365,
    approxLongitude: -1.8932,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-moseley',
    label: 'Moseley village green edge',
    locality: 'Birmingham',
    approxLatitude: 52.4466,
    approxLongitude: -1.8878,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-harborne',
    label: 'Harborne High Street library forecourt',
    locality: 'Birmingham',
    approxLatitude: 52.4597,
    approxLongitude: -1.9436,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-sutton',
    label: 'Sutton Coldfield station forecourt',
    locality: 'Sutton Coldfield',
    approxLatitude: 52.5647,
    approxLongitude: -1.8249,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-man-picc',
    label: 'Manchester Piccadilly station taxi rank side',
    locality: 'Manchester',
    approxLatitude: 53.4774,
    approxLongitude: -2.2309,
    region: 'GB',
    cityId: 'gb-manchester',
  },
  {
    id: 'gb-lon-euston',
    label: 'London Euston station plaza',
    locality: 'London',
    approxLatitude: 51.5282,
    approxLongitude: -0.1337,
    region: 'GB',
    cityId: 'gb-london',
  },
  {
    id: 'gb-lon-london-bridge',
    label: 'London Bridge station Tooley Street entrance',
    locality: 'London',
    approxLatitude: 51.5054,
    approxLongitude: -0.0865,
    region: 'GB',
    cityId: 'gb-london',
  },
  {
    id: 'gb-edi-wavy',
    label: 'Edinburgh Waverley station Market Street exit',
    locality: 'Edinburgh',
    approxLatitude: 55.952,
    approxLongitude: -3.1899,
    region: 'GB',
    cityId: 'gb-edinburgh',
  },
  {
    id: 'gb-glw-central',
    label: 'Glasgow Central station Gordon Street entrance',
    locality: 'Glasgow',
    approxLatitude: 55.859,
    approxLongitude: -4.258,
    region: 'GB',
    cityId: 'gb-glasgow',
  },
  {
    id: 'gb-lpl-lime-st',
    label: 'Liverpool Lime Street station forecourt',
    locality: 'Liverpool',
    approxLatitude: 53.4075,
    approxLongitude: -2.9778,
    region: 'GB',
  },
  {
    id: 'gb-lds-station',
    label: 'Leeds station New Station Street entrance',
    locality: 'Leeds',
    approxLatitude: 53.7955,
    approxLongitude: -1.5491,
    region: 'GB',
    cityId: 'gb-leeds',
  },
  {
    id: 'gb-brs-temple-meads',
    label: 'Bristol Temple Meads station approach',
    locality: 'Bristol',
    approxLatitude: 51.4491,
    approxLongitude: -2.5803,
    region: 'GB',
    cityId: 'gb-bristol',
  },
  {
    id: 'gb-cfd-central',
    label: 'Cardiff Central station forecourt',
    locality: 'Cardiff',
    approxLatitude: 51.4757,
    approxLongitude: -3.1786,
    region: 'GB',
    cityId: 'gb-cardiff',
  },
  {
    id: 'gb-ncl-central',
    label: 'Newcastle Central station portico',
    locality: 'Newcastle',
    approxLatitude: 54.9684,
    approxLongitude: -1.6174,
    region: 'GB',
  },
  {
    id: 'gb-she-station',
    label: 'Sheffield station Sheaf Square entrance',
    locality: 'Sheffield',
    approxLatitude: 53.3781,
    approxLongitude: -1.4621,
    region: 'GB',
  },
  {
    id: 'gb-not-station',
    label: 'Nottingham station Carrington Street entrance',
    locality: 'Nottingham',
    approxLatitude: 52.947,
    approxLongitude: -1.1467,
    region: 'GB',
  },
  {
    id: 'gb-oxf-station',
    label: 'Oxford station forecourt',
    locality: 'Oxford',
    approxLatitude: 51.7535,
    approxLongitude: -1.2701,
    region: 'GB',
  },
  {
    id: 'gb-cam-station',
    label: 'Cambridge station forecourt',
    locality: 'Cambridge',
    approxLatitude: 52.1942,
    approxLongitude: 0.1375,
    region: 'GB',
  },
  {
    id: 'gb-rdg-station',
    label: 'Reading station north entrance',
    locality: 'Reading',
    approxLatitude: 51.4587,
    approxLongitude: -0.9711,
    region: 'GB',
  },
  {
    id: 'gb-btn-station',
    label: 'Brighton station Queens Road entrance',
    locality: 'Brighton',
    approxLatitude: 50.829,
    approxLongitude: -0.1412,
    region: 'GB',
  },
  {
    id: 'gb-bfs-laganbank',
    label: 'Belfast Lanyon Place station entrance',
    locality: 'Belfast',
    approxLatitude: 54.5953,
    approxLongitude: -5.917,
    region: 'GB',
    cityId: 'gb-belfast',
  },
  {
    id: 'gb-cov-station',
    label: 'Coventry station Warwick Road entrance',
    locality: 'Coventry',
    approxLatitude: 52.4008,
    approxLongitude: -1.5135,
    region: 'GB',
    cityId: 'gb-birmingham',
  },
  {
    id: 'gb-lcy-canary',
    label: 'Canary Wharf Crossrail Place public plaza',
    locality: 'London',
    approxLatitude: 51.5054,
    approxLongitude: -0.0215,
    region: 'GB',
    cityId: 'gb-london',
  },
  {
    id: 'de-ber-hbf',
    label: 'Berlin Hauptbahnhof Europaplatz entrance',
    locality: 'Berlin',
    approxLatitude: 52.5251,
    approxLongitude: 13.3694,
    region: 'DE',
    cityId: 'de-berlin',
  },
  {
    id: 'de-ber-alexanderplatz',
    label: 'Alexanderplatz public square edge',
    locality: 'Berlin',
    approxLatitude: 52.5219,
    approxLongitude: 13.4132,
    region: 'DE',
    cityId: 'de-berlin',
  },
  {
    id: 'de-ber-ostbahnhof',
    label: 'Berlin Ostbahnhof forecourt',
    locality: 'Berlin',
    approxLatitude: 52.5105,
    approxLongitude: 13.4347,
    region: 'DE',
    cityId: 'de-berlin',
  },
  {
    id: 'de-muc-hbf',
    label: 'Munich Hauptbahnhof Bahnhofplatz',
    locality: 'Munich',
    approxLatitude: 48.1402,
    approxLongitude: 11.5583,
    region: 'DE',
    cityId: 'de-munich',
  },
  {
    id: 'fr-par-gare-lyon',
    label: 'Paris Gare de Lyon Place Louis Armand',
    locality: 'Paris',
    approxLatitude: 48.8443,
    approxLongitude: 2.3744,
    region: 'FR',
    cityId: 'fr-paris',
  },
  {
    id: 'fr-par-nord',
    label: 'Paris Gare du Nord forecourt',
    locality: 'Paris',
    approxLatitude: 48.8809,
    approxLongitude: 2.3553,
    region: 'FR',
    cityId: 'fr-paris',
  },
  {
    id: 'nl-ams-centraal',
    label: 'Amsterdam Centraal station plaza',
    locality: 'Amsterdam',
    approxLatitude: 52.3791,
    approxLongitude: 4.9003,
    region: 'NL',
    cityId: 'nl-amsterdam',
  },
  {
    id: 'us-nyc-gct',
    label: 'Grand Central Terminal Vanderbilt Avenue entrance',
    locality: 'New York',
    approxLatitude: 40.7527,
    approxLongitude: -73.9772,
    region: 'US',
    cityId: 'us-new-york',
  },
  {
    id: 'us-nyc-penn',
    label: 'Moynihan Train Hall 8th Avenue entrance',
    locality: 'New York',
    approxLatitude: 40.7506,
    approxLongitude: -73.9935,
    region: 'US',
    cityId: 'us-new-york',
  },
  {
    id: 'au-syd-central',
    label: 'Sydney Central station Eddy Avenue entrance',
    locality: 'Sydney',
    approxLatitude: -33.8832,
    approxLongitude: 151.2069,
    region: 'AU',
    cityId: 'au-sydney',
  },
  {
    id: 'jp-tyo-tokyo-st',
    label: 'Tokyo Station Marunouchi central exit',
    locality: 'Tokyo',
    approxLatitude: 35.6812,
    approxLongitude: 139.7671,
    region: 'JP',
    cityId: 'jp-tokyo',
  },
  {
    id: 'ng-los-cms',
    label: 'CMS Lagos public plaza edge',
    locality: 'Lagos',
    approxLatitude: 6.451,
    approxLongitude: 3.391,
    region: 'NG',
    cityId: 'ng-lagos',
  },
  {
    id: 'ie-dub-connolly',
    label: 'Dublin Connolly station forecourt',
    locality: 'Dublin',
    approxLatitude: 53.352,
    approxLongitude: -6.247,
    region: 'IE',
    cityId: 'ie-dublin',
  },
];

/** @deprecated Prefer WORLD_MEETING_PLACE_CATALOG; kept for existing UK pilot imports. */
export const UK_MEETING_PLACE_CATALOG = WORLD_MEETING_PLACE_CATALOG.filter(
  (place) => place.region === 'GB',
);

export function searchMeetingPlaces(options: {
  query?: string;
  region?: string;
  cityId?: string;
  limit?: number;
}): MeetingPlaceSuggestion[] {
  const region = (options.region ?? '').trim().toUpperCase();
  const cityId = (options.cityId ?? '').trim().toLowerCase();
  const query = (options.query ?? '').trim().toLowerCase();
  const limit = Math.min(Math.max(options.limit ?? 8, 1), 30);
  let catalog = WORLD_MEETING_PLACE_CATALOG;
  if (cityId) {
    catalog = catalog.filter((place) => place.cityId === cityId);
  } else if (region) {
    catalog = catalog.filter((place) => place.region === region);
  }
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
  return WORLD_MEETING_PLACE_CATALOG.find((place) => place.id === needle) ?? null;
}

export function findMeetingPlaceByLabel(label: string): MeetingPlaceSuggestion | null {
  const needle = label.trim().toLowerCase();
  if (!needle) return null;
  return (
    WORLD_MEETING_PLACE_CATALOG.find((place) => place.label.toLowerCase() === needle) ?? null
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
