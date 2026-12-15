class MeetingPlaceSuggestion {
  const MeetingPlaceSuggestion({
    required this.id,
    required this.label,
    required this.locality,
    required this.approxLatitude,
    required this.approxLongitude,
    this.region = 'GB',
  });

  final String id;
  final String label;
  final String locality;
  final double approxLatitude;
  final double approxLongitude;
  final String region;

  factory MeetingPlaceSuggestion.fromJson(Map<String, dynamic> json) {
    return MeetingPlaceSuggestion(
      id: json['id'] as String? ?? '',
      label: json['label'] as String? ?? '',
      locality: json['locality'] as String? ?? '',
      approxLatitude: (json['approxLatitude'] as num?)?.toDouble() ?? 0,
      approxLongitude: (json['approxLongitude'] as num?)?.toDouble() ?? 0,
      region: json['region'] as String? ?? 'GB',
    );
  }
}

/// Local demo catalogue mirrored from the UK pilot backend seam.
const localUkMeetingPlaces = <MeetingPlaceSuggestion>[
  MeetingPlaceSuggestion(
    id: 'gb-bhm-new-st',
    label: 'Birmingham New Street station forecourt',
    locality: 'Birmingham',
    approxLatitude: 52.4778,
    approxLongitude: -1.8986,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-bhm-moor-st',
    label: 'Birmingham Moor Street station entrance',
    locality: 'Birmingham',
    approxLatitude: 52.4791,
    approxLongitude: -1.8925,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-sol-station',
    label: 'Solihull station entrance',
    locality: 'Solihull',
    approxLatitude: 52.4144,
    approxLongitude: -1.7559,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-selly-oak-station',
    label: 'Selly Oak station car park entrance',
    locality: 'Birmingham',
    approxLatitude: 52.4471,
    approxLongitude: -1.9358,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-kings-heath',
    label: 'Kings Heath High Street public car park',
    locality: 'Birmingham',
    approxLatitude: 52.4365,
    approxLongitude: -1.8932,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-moseley',
    label: 'Moseley village green edge',
    locality: 'Birmingham',
    approxLatitude: 52.4466,
    approxLongitude: -1.8878,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-harborne',
    label: 'Harborne High Street library forecourt',
    locality: 'Birmingham',
    approxLatitude: 52.4597,
    approxLongitude: -1.9436,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-sutton',
    label: 'Sutton Coldfield station forecourt',
    locality: 'Sutton Coldfield',
    approxLatitude: 52.5647,
    approxLongitude: -1.8249,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-man-picc',
    label: 'Manchester Piccadilly station taxi rank side',
    locality: 'Manchester',
    approxLatitude: 53.4774,
    approxLongitude: -2.2309,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-lon-euston',
    label: 'London Euston station plaza',
    locality: 'London',
    approxLatitude: 51.5282,
    approxLongitude: -0.1337,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-lon-london-bridge',
    label: 'London Bridge station Tooley Street entrance',
    locality: 'London',
    approxLatitude: 51.5054,
    approxLongitude: -0.0865,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-edi-wavy',
    label: 'Edinburgh Waverley station Market Street exit',
    locality: 'Edinburgh',
    approxLatitude: 55.952,
    approxLongitude: -3.1899,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-glw-central',
    label: 'Glasgow Central station Gordon Street entrance',
    locality: 'Glasgow',
    approxLatitude: 55.859,
    approxLongitude: -4.258,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-lpl-lime-st',
    label: 'Liverpool Lime Street station forecourt',
    locality: 'Liverpool',
    approxLatitude: 53.4075,
    approxLongitude: -2.9778,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-lds-station',
    label: 'Leeds station New Station Street entrance',
    locality: 'Leeds',
    approxLatitude: 53.7955,
    approxLongitude: -1.5491,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-brs-temple-meads',
    label: 'Bristol Temple Meads station approach',
    locality: 'Bristol',
    approxLatitude: 51.4491,
    approxLongitude: -2.5803,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-cfd-central',
    label: 'Cardiff Central station forecourt',
    locality: 'Cardiff',
    approxLatitude: 51.4757,
    approxLongitude: -3.1786,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-ncl-central',
    label: 'Newcastle Central station portico',
    locality: 'Newcastle',
    approxLatitude: 54.9684,
    approxLongitude: -1.6174,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-she-station',
    label: 'Sheffield station Sheaf Square entrance',
    locality: 'Sheffield',
    approxLatitude: 53.3781,
    approxLongitude: -1.4621,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-not-station',
    label: 'Nottingham station Carrington Street entrance',
    locality: 'Nottingham',
    approxLatitude: 52.947,
    approxLongitude: -1.1467,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-oxf-station',
    label: 'Oxford station forecourt',
    locality: 'Oxford',
    approxLatitude: 51.7535,
    approxLongitude: -1.2701,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-cam-station',
    label: 'Cambridge station forecourt',
    locality: 'Cambridge',
    approxLatitude: 52.1942,
    approxLongitude: 0.1375,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-rdg-station',
    label: 'Reading station north entrance',
    locality: 'Reading',
    approxLatitude: 51.4587,
    approxLongitude: -0.9711,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-btn-station',
    label: 'Brighton station Queens Road entrance',
    locality: 'Brighton',
    approxLatitude: 50.829,
    approxLongitude: -0.1412,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-bfs-laganbank',
    label: 'Belfast Lanyon Place station entrance',
    locality: 'Belfast',
    approxLatitude: 54.5953,
    approxLongitude: -5.917,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-cov-station',
    label: 'Coventry station Warwick Road entrance',
    locality: 'Coventry',
    approxLatitude: 52.4008,
    approxLongitude: -1.5135,
  ),
  MeetingPlaceSuggestion(
    id: 'gb-lcy-canary',
    label: 'Canary Wharf Crossrail Place public plaza',
    locality: 'London',
    approxLatitude: 51.5054,
    approxLongitude: -0.0215,
  ),
];
