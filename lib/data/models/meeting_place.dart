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
];
