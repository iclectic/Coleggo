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
  {
    id: 'ie-dub-heuston',
    label: 'Dublin Heuston station forecourt',
    locality: 'Dublin',
    approxLatitude: 53.3464,
    approxLongitude: -6.2918,
    region: 'IE',
    cityId: 'ie-dublin',
  },
  {
    id: 'de-muc-marienplatz',
    label: 'Munich Marienplatz public square edge',
    locality: 'Munich',
    approxLatitude: 48.1374,
    approxLongitude: 11.5755,
    region: 'DE',
    cityId: 'de-munich',
  },
  {
    id: 'de-ham-hbf',
    label: 'Hamburg Hauptbahnhof Kirchenallee entrance',
    locality: 'Hamburg',
    approxLatitude: 53.5528,
    approxLongitude: 10.0067,
    region: 'DE',
    cityId: 'de-hamburg',
  },
  {
    id: 'de-ham-dammtor',
    label: 'Hamburg Dammtor station forecourt',
    locality: 'Hamburg',
    approxLatitude: 53.5607,
    approxLongitude: 9.9896,
    region: 'DE',
    cityId: 'de-hamburg',
  },
  {
    id: 'de-fra-hbf',
    label: 'Frankfurt Hauptbahnhof Am Hauptbahnhof plaza',
    locality: 'Frankfurt',
    approxLatitude: 50.1072,
    approxLongitude: 8.6638,
    region: 'DE',
    cityId: 'de-frankfurt',
  },
  {
    id: 'de-fra-hauptwache',
    label: 'Frankfurt Hauptwache public square',
    locality: 'Frankfurt',
    approxLatitude: 50.1136,
    approxLongitude: 8.6786,
    region: 'DE',
    cityId: 'de-frankfurt',
  },
  {
    id: 'fr-lyo-part-dieu',
    label: 'Lyon Part-Dieu station Place Charles Béraudier',
    locality: 'Lyon',
    approxLatitude: 45.7606,
    approxLongitude: 4.8594,
    region: 'FR',
    cityId: 'fr-lyon',
  },
  {
    id: 'fr-lyo-perrache',
    label: 'Lyon Perrache station public forecourt',
    locality: 'Lyon',
    approxLatitude: 45.7485,
    approxLongitude: 4.8258,
    region: 'FR',
    cityId: 'fr-lyon',
  },
  {
    id: 'nl-ams-amstel',
    label: 'Amsterdam Amstel station plaza',
    locality: 'Amsterdam',
    approxLatitude: 52.3467,
    approxLongitude: 4.9178,
    region: 'NL',
    cityId: 'nl-amsterdam',
  },
  {
    id: 'be-bru-midi',
    label: 'Brussels Midi/Zuid station Avenue Fonsny entrance',
    locality: 'Brussels',
    approxLatitude: 50.8352,
    approxLongitude: 4.3356,
    region: 'BE',
    cityId: 'be-brussels',
  },
  {
    id: 'be-bru-central',
    label: 'Brussels Central station Carrefour de l’Europe',
    locality: 'Brussels',
    approxLatitude: 50.8455,
    approxLongitude: 4.3571,
    region: 'BE',
    cityId: 'be-brussels',
  },
  {
    id: 'es-mad-atocha',
    label: 'Madrid Atocha station Plaza Emperador Carlos V',
    locality: 'Madrid',
    approxLatitude: 40.4065,
    approxLongitude: -3.6895,
    region: 'ES',
    cityId: 'es-madrid',
  },
  {
    id: 'es-mad-chamartin',
    label: 'Madrid Chamartín station forecourt',
    locality: 'Madrid',
    approxLatitude: 40.4722,
    approxLongitude: -3.6826,
    region: 'ES',
    cityId: 'es-madrid',
  },
  {
    id: 'es-bcn-sants',
    label: 'Barcelona Sants station Plaça dels Països Catalans',
    locality: 'Barcelona',
    approxLatitude: 41.3792,
    approxLongitude: 2.1402,
    region: 'ES',
    cityId: 'es-barcelona',
  },
  {
    id: 'es-bcn-catalunya',
    label: 'Plaça de Catalunya public square edge',
    locality: 'Barcelona',
    approxLatitude: 41.387,
    approxLongitude: 2.1701,
    region: 'ES',
    cityId: 'es-barcelona',
  },
  {
    id: 'it-rom-termini',
    label: 'Rome Termini station Piazza dei Cinquecento',
    locality: 'Rome',
    approxLatitude: 41.9009,
    approxLongitude: 12.5022,
    region: 'IT',
    cityId: 'it-rome',
  },
  {
    id: 'it-rom-tiburtina',
    label: 'Rome Tiburtina station forecourt',
    locality: 'Rome',
    approxLatitude: 41.9107,
    approxLongitude: 12.5304,
    region: 'IT',
    cityId: 'it-rome',
  },
  {
    id: 'it-mil-centrale',
    label: 'Milan Centrale Piazza Duca d’Aosta',
    locality: 'Milan',
    approxLatitude: 45.4863,
    approxLongitude: 9.2045,
    region: 'IT',
    cityId: 'it-milan',
  },
  {
    id: 'it-mil-cadorna',
    label: 'Milan Cadorna station Piazzale Luigi Cadorna',
    locality: 'Milan',
    approxLatitude: 45.4684,
    approxLongitude: 9.1766,
    region: 'IT',
    cityId: 'it-milan',
  },
  {
    id: 'pl-waw-centralna',
    label: 'Warsaw Central station Aleje Jerozolimskie entrance',
    locality: 'Warsaw',
    approxLatitude: 52.2288,
    approxLongitude: 21.0032,
    region: 'PL',
    cityId: 'pl-warsaw',
  },
  {
    id: 'pl-waw-wschodnia',
    label: 'Warsaw East station forecourt',
    locality: 'Warsaw',
    approxLatitude: 52.2516,
    approxLongitude: 21.0522,
    region: 'PL',
    cityId: 'pl-warsaw',
  },
  {
    id: 'cz-prg-hlavni',
    label: 'Prague hlavní nádraží Wilsonova entrance',
    locality: 'Prague',
    approxLatitude: 50.0831,
    approxLongitude: 14.435,
    region: 'CZ',
    cityId: 'cz-prague',
  },
  {
    id: 'cz-prg-andel',
    label: 'Prague Anděl public square edge',
    locality: 'Prague',
    approxLatitude: 50.0704,
    approxLongitude: 14.4037,
    region: 'CZ',
    cityId: 'cz-prague',
  },
  {
    id: 'at-vie-hbf',
    label: 'Vienna Hauptbahnhof Südtiroler Platz',
    locality: 'Vienna',
    approxLatitude: 48.185,
    approxLongitude: 16.3788,
    region: 'AT',
    cityId: 'at-vienna',
  },
  {
    id: 'at-vie-westbahnhof',
    label: 'Vienna Westbahnhof Europaplatz',
    locality: 'Vienna',
    approxLatitude: 48.1966,
    approxLongitude: 16.3375,
    region: 'AT',
    cityId: 'at-vienna',
  },
  {
    id: 'se-sto-central',
    label: 'Stockholm Central station Vasagatan entrance',
    locality: 'Stockholm',
    approxLatitude: 59.33,
    approxLongitude: 18.057,
    region: 'SE',
    cityId: 'se-stockholm',
  },
  {
    id: 'se-sto-slussen',
    label: 'Slussen public transport plaza',
    locality: 'Stockholm',
    approxLatitude: 59.3208,
    approxLongitude: 18.0725,
    region: 'SE',
    cityId: 'se-stockholm',
  },
  {
    id: 'dk-cph-hovedbanen',
    label: 'Copenhagen Central station Banegårdspladsen',
    locality: 'Copenhagen',
    approxLatitude: 55.6729,
    approxLongitude: 12.5645,
    region: 'DK',
    cityId: 'dk-copenhagen',
  },
  {
    id: 'dk-cph-norreport',
    label: 'Nørreport station public plaza',
    locality: 'Copenhagen',
    approxLatitude: 55.6831,
    approxLongitude: 12.5715,
    region: 'DK',
    cityId: 'dk-copenhagen',
  },
  {
    id: 'us-chi-union',
    label: 'Chicago Union Station Canal Street entrance',
    locality: 'Chicago',
    approxLatitude: 41.8787,
    approxLongitude: -87.6403,
    region: 'US',
    cityId: 'us-chicago',
  },
  {
    id: 'us-chi-ogilvie',
    label: 'Ogilvie Transportation Center Madison Street plaza',
    locality: 'Chicago',
    approxLatitude: 41.8827,
    approxLongitude: -87.6403,
    region: 'US',
    cityId: 'us-chicago',
  },
  {
    id: 'us-sfo-transbay',
    label: 'Salesforce Transit Center Mission Street plaza',
    locality: 'San Francisco',
    approxLatitude: 37.7896,
    approxLongitude: -122.3965,
    region: 'US',
    cityId: 'us-san-francisco',
  },
  {
    id: 'us-sfo-civic',
    label: 'Civic Center Plaza public edge',
    locality: 'San Francisco',
    approxLatitude: 37.7793,
    approxLongitude: -122.4192,
    region: 'US',
    cityId: 'us-san-francisco',
  },
  {
    id: 'us-lax-union',
    label: 'Los Angeles Union Station Alameda Street entrance',
    locality: 'Los Angeles',
    approxLatitude: 34.0561,
    approxLongitude: -118.2342,
    region: 'US',
    cityId: 'us-los-angeles',
  },
  {
    id: 'us-lax-pershing',
    label: 'Pershing Square public park edge',
    locality: 'Los Angeles',
    approxLatitude: 34.0484,
    approxLongitude: -118.253,
    region: 'US',
    cityId: 'us-los-angeles',
  },
  {
    id: 'ca-tor-union',
    label: 'Toronto Union Station Front Street plaza',
    locality: 'Toronto',
    approxLatitude: 43.6453,
    approxLongitude: -79.3806,
    region: 'CA',
    cityId: 'ca-toronto',
  },
  {
    id: 'ca-tor-dundas',
    label: 'Yonge-Dundas Square public edge',
    locality: 'Toronto',
    approxLatitude: 43.6561,
    approxLongitude: -79.3802,
    region: 'CA',
    cityId: 'ca-toronto',
  },
  {
    id: 'ca-van-pacific',
    label: 'Pacific Central Station Main Street entrance',
    locality: 'Vancouver',
    approxLatitude: 49.2737,
    approxLongitude: -123.098,
    region: 'CA',
    cityId: 'ca-vancouver',
  },
  {
    id: 'ca-van-waterfront',
    label: 'Waterfront Station Cordova Street plaza',
    locality: 'Vancouver',
    approxLatitude: 49.2856,
    approxLongitude: -123.1115,
    region: 'CA',
    cityId: 'ca-vancouver',
  },
  {
    id: 'au-syd-circular-quay',
    label: 'Circular Quay ferry wharf public plaza',
    locality: 'Sydney',
    approxLatitude: -33.8612,
    approxLongitude: 151.2108,
    region: 'AU',
    cityId: 'au-sydney',
  },
  {
    id: 'au-mel-southern-cross',
    label: 'Southern Cross station Spencer Street entrance',
    locality: 'Melbourne',
    approxLatitude: -37.8183,
    approxLongitude: 144.9525,
    region: 'AU',
    cityId: 'au-melbourne',
  },
  {
    id: 'au-mel-flinders',
    label: 'Flinders Street station public forecourt',
    locality: 'Melbourne',
    approxLatitude: -37.8183,
    approxLongitude: 144.9671,
    region: 'AU',
    cityId: 'au-melbourne',
  },
  {
    id: 'jp-tyo-shinjuku-west',
    label: 'Shinjuku station west exit plaza',
    locality: 'Tokyo',
    approxLatitude: 35.6896,
    approxLongitude: 139.6986,
    region: 'JP',
    cityId: 'jp-tokyo',
  },
  {
    id: 'sg-sin-marina-bay',
    label: 'Marina Bay MRT public plaza',
    locality: 'Singapore',
    approxLatitude: 1.2762,
    approxLongitude: 103.8545,
    region: 'SG',
    cityId: 'sg-singapore',
  },
  {
    id: 'sg-sin-orchard',
    label: 'Orchard MRT Exit B public walkway',
    locality: 'Singapore',
    approxLatitude: 1.3048,
    approxLongitude: 103.8318,
    region: 'SG',
    cityId: 'sg-singapore',
  },
  {
    id: 'hk-hkg-central',
    label: 'Hong Kong Central Station public exit plaza',
    locality: 'Hong Kong',
    approxLatitude: 22.2819,
    approxLongitude: 114.1583,
    region: 'HK',
    cityId: 'hk-hong-kong',
  },
  {
    id: 'hk-hkg-kowloon',
    label: 'Kowloon Station Elements public plaza',
    locality: 'Hong Kong',
    approxLatitude: 22.3045,
    approxLongitude: 114.1615,
    region: 'HK',
    cityId: 'hk-hong-kong',
  },
  {
    id: 'ae-dxb-burj',
    label: 'Burj Khalifa / Dubai Mall metro station plaza',
    locality: 'Dubai',
    approxLatitude: 25.2012,
    approxLongitude: 55.2697,
    region: 'AE',
    cityId: 'ae-dubai',
  },
  {
    id: 'ae-dxb-union',
    label: 'Union metro station public plaza',
    locality: 'Dubai',
    approxLatitude: 25.266,
    approxLongitude: 55.3167,
    region: 'AE',
    cityId: 'ae-dubai',
  },
  {
    id: 'in-bom-csmt',
    label: 'Chhatrapati Shivaji Maharaj Terminus forecourt',
    locality: 'Mumbai',
    approxLatitude: 18.9398,
    approxLongitude: 72.8355,
    region: 'IN',
    cityId: 'in-mumbai',
  },
  {
    id: 'in-bom-churchgate',
    label: 'Churchgate station public forecourt',
    locality: 'Mumbai',
    approxLatitude: 18.935,
    approxLongitude: 72.8272,
    region: 'IN',
    cityId: 'in-mumbai',
  },
  {
    id: 'in-del-new-delhi',
    label: 'New Delhi railway station Ajmeri Gate side',
    locality: 'Delhi',
    approxLatitude: 28.642,
    approxLongitude: 77.219,
    region: 'IN',
    cityId: 'in-delhi',
  },
  {
    id: 'in-del-rajiv-chowk',
    label: 'Rajiv Chowk metro public plaza',
    locality: 'Delhi',
    approxLatitude: 28.6328,
    approxLongitude: 77.2197,
    region: 'IN',
    cityId: 'in-delhi',
  },
  {
    id: 'ng-los-ikeja',
    label: 'Ikeja City Mall public entrance plaza',
    locality: 'Lagos',
    approxLatitude: 6.6143,
    approxLongitude: 3.3579,
    region: 'NG',
    cityId: 'ng-lagos',
  },
  {
    id: 'ke-nbo-railway',
    label: 'Nairobi railway station public forecourt',
    locality: 'Nairobi',
    approxLatitude: -1.2926,
    approxLongitude: 36.8235,
    region: 'KE',
    cityId: 'ke-nairobi',
  },
  {
    id: 'ke-nbo-kicc',
    label: 'Kenyatta International Convention Centre public plaza',
    locality: 'Nairobi',
    approxLatitude: -1.2884,
    approxLongitude: 36.8231,
    region: 'KE',
    cityId: 'ke-nairobi',
  },
  {
    id: 'za-jnb-park',
    label: 'Johannesburg Park Station Rissik Street entrance',
    locality: 'Johannesburg',
    approxLatitude: -26.1952,
    approxLongitude: 28.0416,
    region: 'ZA',
    cityId: 'za-johannesburg',
  },
  {
    id: 'za-jnb-sandton',
    label: 'Sandton Gautrain station public plaza',
    locality: 'Johannesburg',
    approxLatitude: -26.108,
    approxLongitude: 28.0567,
    region: 'ZA',
    cityId: 'za-johannesburg',
  },
  {
    id: 'br-sao-luz',
    label: 'Estação da Luz public forecourt',
    locality: 'São Paulo',
    approxLatitude: -23.5365,
    approxLongitude: -46.6331,
    region: 'BR',
    cityId: 'br-sao-paulo',
  },
  {
    id: 'br-sao-pinheiros',
    label: 'Pinheiros station public plaza',
    locality: 'São Paulo',
    approxLatitude: -23.5667,
    approxLongitude: -46.702,
    region: 'BR',
    cityId: 'br-sao-paulo',
  },
  {
    id: 'mx-mex-buenavista',
    label: 'Buenavista station public plaza',
    locality: 'Mexico City',
    approxLatitude: 19.4465,
    approxLongitude: -99.1527,
    region: 'MX',
    cityId: 'mx-mexico-city',
  },
  {
    id: 'mx-mex-zocalo',
    label: 'Zócalo public square edge',
    locality: 'Mexico City',
    approxLatitude: 19.4326,
    approxLongitude: -99.1332,
    region: 'MX',
    cityId: 'mx-mexico-city',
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
