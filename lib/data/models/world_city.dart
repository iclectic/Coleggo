class WorldCity {
  const WorldCity({
    required this.id,
    required this.name,
    required this.countryCode,
    required this.countryName,
    required this.latitude,
    required this.longitude,
    required this.timeZone,
    this.distanceKm,
  });

  final String id;
  final String name;
  final String countryCode;
  final String countryName;
  final double latitude;
  final double longitude;
  final String timeZone;
  final double? distanceKm;

  String get displayLabel => '$name, $countryName';

  factory WorldCity.fromJson(Map<String, dynamic> json) {
    return WorldCity(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? '',
      countryCode: json['countryCode'] as String? ?? '',
      countryName: json['countryName'] as String? ?? '',
      latitude: (json['latitude'] as num?)?.toDouble() ?? 0,
      longitude: (json['longitude'] as num?)?.toDouble() ?? 0,
      timeZone: json['timeZone'] as String? ?? 'UTC',
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'countryCode': countryCode,
        'countryName': countryName,
        'latitude': latitude,
        'longitude': longitude,
        'timeZone': timeZone,
        if (distanceKm != null) 'distanceKm': distanceKm,
      };
}

/// Local demo catalogue mirrored from the backend world-cities seam.
const localWorldCities = <WorldCity>[
  WorldCity(
    id: 'gb-birmingham',
    name: 'Birmingham',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 52.4862,
    longitude: -1.8904,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'gb-london',
    name: 'London',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 51.5074,
    longitude: -0.1278,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'gb-manchester',
    name: 'Manchester',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 53.4808,
    longitude: -2.2426,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'de-berlin',
    name: 'Berlin',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 52.52,
    longitude: 13.405,
    timeZone: 'Europe/Berlin',
  ),
  WorldCity(
    id: 'de-munich',
    name: 'Munich',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 48.1351,
    longitude: 11.582,
    timeZone: 'Europe/Berlin',
  ),
  WorldCity(
    id: 'fr-paris',
    name: 'Paris',
    countryCode: 'FR',
    countryName: 'France',
    latitude: 48.8566,
    longitude: 2.3522,
    timeZone: 'Europe/Paris',
  ),
  WorldCity(
    id: 'nl-amsterdam',
    name: 'Amsterdam',
    countryCode: 'NL',
    countryName: 'Netherlands',
    latitude: 52.3676,
    longitude: 4.9041,
    timeZone: 'Europe/Amsterdam',
  ),
  WorldCity(
    id: 'us-new-york',
    name: 'New York',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 40.7128,
    longitude: -74.006,
    timeZone: 'America/New_York',
  ),
  WorldCity(
    id: 'au-sydney',
    name: 'Sydney',
    countryCode: 'AU',
    countryName: 'Australia',
    latitude: -33.8688,
    longitude: 151.2093,
    timeZone: 'Australia/Sydney',
  ),
  WorldCity(
    id: 'jp-tokyo',
    name: 'Tokyo',
    countryCode: 'JP',
    countryName: 'Japan',
    latitude: 35.6762,
    longitude: 139.6503,
    timeZone: 'Asia/Tokyo',
  ),
  WorldCity(
    id: 'ng-lagos',
    name: 'Lagos',
    countryCode: 'NG',
    countryName: 'Nigeria',
    latitude: 6.5244,
    longitude: 3.3792,
    timeZone: 'Africa/Lagos',
  ),
  WorldCity(
    id: 'ie-dublin',
    name: 'Dublin',
    countryCode: 'IE',
    countryName: 'Ireland',
    latitude: 53.3498,
    longitude: -6.2603,
    timeZone: 'Europe/Dublin',
  ),
];

const defaultWorldCityId = 'gb-birmingham';

WorldCity? findLocalWorldCityById(String id) {
  final needle = id.trim().toLowerCase();
  if (needle.isEmpty) return null;
  for (final city in localWorldCities) {
    if (city.id == needle) return city;
  }
  return null;
}
