class WorldCity {
  const WorldCity({
    required this.id,
    required this.name,
    required this.countryCode,
    required this.countryName,
    required this.latitude,
    required this.longitude,
    required this.timeZone,
    this.town,
    this.landmarkCityId,
    this.distanceKm,
  });

  final String id;
  final String name;
  final String countryCode;
  final String countryName;
  final double latitude;
  final double longitude;
  final String timeZone;

  /// More specific locality than [name], such as a town or suburb.
  final String? town;

  /// Nearby curated city used for public pickup landmarks, if any.
  final String? landmarkCityId;
  final double? distanceKm;

  /// Town, city and country when those parts differ, otherwise city and country.
  String get displayLabel {
    final parts = <String>[];
    void add(String? value) {
      final text = value?.trim() ?? '';
      if (text.isEmpty) return;
      if (parts.any((part) => part.toLowerCase() == text.toLowerCase())) {
        return;
      }
      parts.add(text);
    }

    add(town);
    add(name);
    add(countryName);
    if (parts.isEmpty) return 'Your location';
    return parts.join(', ');
  }

  /// Short map title: town when known, otherwise the city or location name.
  String get mapTitle {
    final localTown = town?.trim() ?? '';
    if (localTown.isNotEmpty) return localTown;
    final cityName = name.trim();
    if (cityName.isNotEmpty) return cityName;
    return 'Your location';
  }

  factory WorldCity.fromJson(Map<String, dynamic> json) {
    return WorldCity(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? '',
      countryCode: json['countryCode'] as String? ?? '',
      countryName: json['countryName'] as String? ?? '',
      latitude: (json['latitude'] as num?)?.toDouble() ?? 0,
      longitude: (json['longitude'] as num?)?.toDouble() ?? 0,
      timeZone: json['timeZone'] as String? ?? 'UTC',
      town: json['town'] as String?,
      landmarkCityId: json['landmarkCityId'] as String?,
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
    if (town != null && town!.trim().isNotEmpty) 'town': town,
    if (landmarkCityId != null && landmarkCityId!.trim().isNotEmpty)
      'landmarkCityId': landmarkCityId,
    if (distanceKm != null) 'distanceKm': distanceKm,
  };
}

/// Curated city id to use when loading public pickup landmarks for [city].
String? landmarkCityIdFor(WorldCity city) {
  final explicit = city.landmarkCityId?.trim() ?? '';
  if (explicit.isNotEmpty && findLocalWorldCityById(explicit) != null) {
    return explicit;
  }
  if (findLocalWorldCityById(city.id) != null) return city.id;
  return null;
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
    id: 'gb-edinburgh',
    name: 'Edinburgh',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 55.9533,
    longitude: -3.1883,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'gb-glasgow',
    name: 'Glasgow',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 55.8642,
    longitude: -4.2518,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'gb-leeds',
    name: 'Leeds',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 53.8008,
    longitude: -1.5491,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'gb-bristol',
    name: 'Bristol',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 51.4545,
    longitude: -2.5879,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'gb-cardiff',
    name: 'Cardiff',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 51.4816,
    longitude: -3.1791,
    timeZone: 'Europe/London',
  ),
  WorldCity(
    id: 'gb-belfast',
    name: 'Belfast',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    latitude: 54.5973,
    longitude: -5.9301,
    timeZone: 'Europe/London',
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
    id: 'de-hamburg',
    name: 'Hamburg',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 53.5511,
    longitude: 9.9937,
    timeZone: 'Europe/Berlin',
  ),
  WorldCity(
    id: 'de-frankfurt',
    name: 'Frankfurt',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 50.1109,
    longitude: 8.6821,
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
    id: 'fr-lyon',
    name: 'Lyon',
    countryCode: 'FR',
    countryName: 'France',
    latitude: 45.764,
    longitude: 4.8357,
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
    id: 'be-brussels',
    name: 'Brussels',
    countryCode: 'BE',
    countryName: 'Belgium',
    latitude: 50.8503,
    longitude: 4.3517,
    timeZone: 'Europe/Brussels',
  ),
  WorldCity(
    id: 'es-madrid',
    name: 'Madrid',
    countryCode: 'ES',
    countryName: 'Spain',
    latitude: 40.4168,
    longitude: -3.7038,
    timeZone: 'Europe/Madrid',
  ),
  WorldCity(
    id: 'es-barcelona',
    name: 'Barcelona',
    countryCode: 'ES',
    countryName: 'Spain',
    latitude: 41.3874,
    longitude: 2.1686,
    timeZone: 'Europe/Madrid',
  ),
  WorldCity(
    id: 'it-rome',
    name: 'Rome',
    countryCode: 'IT',
    countryName: 'Italy',
    latitude: 41.9028,
    longitude: 12.4964,
    timeZone: 'Europe/Rome',
  ),
  WorldCity(
    id: 'it-milan',
    name: 'Milan',
    countryCode: 'IT',
    countryName: 'Italy',
    latitude: 45.4642,
    longitude: 9.19,
    timeZone: 'Europe/Rome',
  ),
  WorldCity(
    id: 'pl-warsaw',
    name: 'Warsaw',
    countryCode: 'PL',
    countryName: 'Poland',
    latitude: 52.2297,
    longitude: 21.0122,
    timeZone: 'Europe/Warsaw',
  ),
  WorldCity(
    id: 'cz-prague',
    name: 'Prague',
    countryCode: 'CZ',
    countryName: 'Czechia',
    latitude: 50.0755,
    longitude: 14.4378,
    timeZone: 'Europe/Prague',
  ),
  WorldCity(
    id: 'at-vienna',
    name: 'Vienna',
    countryCode: 'AT',
    countryName: 'Austria',
    latitude: 48.2082,
    longitude: 16.3738,
    timeZone: 'Europe/Vienna',
  ),
  WorldCity(
    id: 'se-stockholm',
    name: 'Stockholm',
    countryCode: 'SE',
    countryName: 'Sweden',
    latitude: 59.3293,
    longitude: 18.0686,
    timeZone: 'Europe/Stockholm',
  ),
  WorldCity(
    id: 'dk-copenhagen',
    name: 'Copenhagen',
    countryCode: 'DK',
    countryName: 'Denmark',
    latitude: 55.6761,
    longitude: 12.5683,
    timeZone: 'Europe/Copenhagen',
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
    id: 'us-chicago',
    name: 'Chicago',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 41.8781,
    longitude: -87.6298,
    timeZone: 'America/Chicago',
  ),
  WorldCity(
    id: 'us-san-francisco',
    name: 'San Francisco',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 37.7749,
    longitude: -122.4194,
    timeZone: 'America/Los_Angeles',
  ),
  WorldCity(
    id: 'us-los-angeles',
    name: 'Los Angeles',
    countryCode: 'US',
    countryName: 'United States',
    latitude: 34.0522,
    longitude: -118.2437,
    timeZone: 'America/Los_Angeles',
  ),
  WorldCity(
    id: 'ca-toronto',
    name: 'Toronto',
    countryCode: 'CA',
    countryName: 'Canada',
    latitude: 43.6532,
    longitude: -79.3832,
    timeZone: 'America/Toronto',
  ),
  WorldCity(
    id: 'ca-vancouver',
    name: 'Vancouver',
    countryCode: 'CA',
    countryName: 'Canada',
    latitude: 49.2827,
    longitude: -123.1207,
    timeZone: 'America/Vancouver',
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
    id: 'au-melbourne',
    name: 'Melbourne',
    countryCode: 'AU',
    countryName: 'Australia',
    latitude: -37.8136,
    longitude: 144.9631,
    timeZone: 'Australia/Melbourne',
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
    id: 'sg-singapore',
    name: 'Singapore',
    countryCode: 'SG',
    countryName: 'Singapore',
    latitude: 1.3521,
    longitude: 103.8198,
    timeZone: 'Asia/Singapore',
  ),
  WorldCity(
    id: 'hk-hong-kong',
    name: 'Hong Kong',
    countryCode: 'HK',
    countryName: 'Hong Kong',
    latitude: 22.3193,
    longitude: 114.1694,
    timeZone: 'Asia/Hong_Kong',
  ),
  WorldCity(
    id: 'ae-dubai',
    name: 'Dubai',
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    latitude: 25.2048,
    longitude: 55.2708,
    timeZone: 'Asia/Dubai',
  ),
  WorldCity(
    id: 'in-mumbai',
    name: 'Mumbai',
    countryCode: 'IN',
    countryName: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timeZone: 'Asia/Kolkata',
  ),
  WorldCity(
    id: 'in-delhi',
    name: 'Delhi',
    countryCode: 'IN',
    countryName: 'India',
    latitude: 28.7041,
    longitude: 77.1025,
    timeZone: 'Asia/Kolkata',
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
    id: 'ke-nairobi',
    name: 'Nairobi',
    countryCode: 'KE',
    countryName: 'Kenya',
    latitude: -1.2921,
    longitude: 36.8219,
    timeZone: 'Africa/Nairobi',
  ),
  WorldCity(
    id: 'za-johannesburg',
    name: 'Johannesburg',
    countryCode: 'ZA',
    countryName: 'South Africa',
    latitude: -26.2041,
    longitude: 28.0473,
    timeZone: 'Africa/Johannesburg',
  ),
  WorldCity(
    id: 'br-sao-paulo',
    name: 'São Paulo',
    countryCode: 'BR',
    countryName: 'Brazil',
    latitude: -23.5505,
    longitude: -46.6333,
    timeZone: 'America/Sao_Paulo',
  ),
  WorldCity(
    id: 'mx-mexico-city',
    name: 'Mexico City',
    countryCode: 'MX',
    countryName: 'Mexico',
    latitude: 19.4326,
    longitude: -99.1332,
    timeZone: 'America/Mexico_City',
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
