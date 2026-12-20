import 'dart:math' as math;

import 'package:dio/dio.dart';

import '../models/world_city.dart';

/// Distance within which a curated city can supply public pickup landmarks.
const double kLandmarkCityMaxKm = 80;

/// Resolves town, city and country from approximate device coordinates.
///
/// Lookups are not stored as a home location.
class PlaceLookupService {
  PlaceLookupService({Dio? dio}) : _dio = dio ?? Dio();

  final Dio _dio;

  Future<WorldCity> resolve({
    required double latitude,
    required double longitude,
    WorldCity? backendPlace,
  }) async {
    if (backendPlace != null && backendPlace.id.isNotEmpty) {
      return backendPlace;
    }
    try {
      final response = await _dio.get<Map<String, dynamic>>(
        'https://nominatim.openstreetmap.org/reverse',
        queryParameters: {
          'lat': latitude,
          'lon': longitude,
          'format': 'jsonv2',
          'addressdetails': 1,
          'zoom': 14,
        },
        options: Options(
          headers: {
            'Accept': 'application/json',
            'User-Agent':
                'Coleggo/1.0 (workplace commute maps; github.com/iclectic/Coleggo)',
          },
          responseType: ResponseType.json,
          sendTimeout: const Duration(seconds: 8),
          receiveTimeout: const Duration(seconds: 8),
        ),
      );
      final parsed = parseNominatimReverse(
        response.data,
        latitude: latitude,
        longitude: longitude,
      );
      if (parsed != null) return parsed;
    } on DioException {
      // Fall through to the offline framing below.
    }
    return fallbackResolvedPlace(latitude: latitude, longitude: longitude);
  }
}

/// Offline framing that stays on the device coordinates.
WorldCity fallbackResolvedPlace({
  required double latitude,
  required double longitude,
}) {
  final nearest = nearestLocalWorldCity(latitude, longitude);
  if (nearest != null && nearest.distanceKm <= kLandmarkCityMaxKm) {
    return WorldCity(
      id: nearest.city.id,
      name: nearest.city.name,
      countryCode: nearest.city.countryCode,
      countryName: nearest.city.countryName,
      latitude: latitude,
      longitude: longitude,
      timeZone: nearest.city.timeZone,
      landmarkCityId: nearest.city.id,
      distanceKm: nearest.distanceKm,
    );
  }
  return WorldCity(
    id: 'device-local',
    name: 'Your location',
    countryCode: '',
    countryName: '',
    latitude: latitude,
    longitude: longitude,
    timeZone: nearest?.city.timeZone ?? 'UTC',
  );
}

/// Parse a Nominatim reverse-geocode payload into a town, city and country.
WorldCity? parseNominatimReverse(
  Map<String, dynamic>? payload, {
  required double latitude,
  required double longitude,
}) {
  if (payload == null || payload['error'] != null) return null;
  final rawAddress = payload['address'];
  if (rawAddress is! Map) return null;
  final address = rawAddress.map(
    (key, value) => MapEntry(key.toString(), value?.toString() ?? ''),
  );

  String clean(String key) => (address[key] ?? '').trim();

  final cityName = _firstNonEmpty([
    clean('city'),
    clean('town'),
    clean('village'),
    clean('municipality'),
    clean('county'),
    clean('state'),
  ]);
  final townCandidate = _firstNonEmpty([
    clean('suburb'),
    clean('hamlet'),
    clean('village'),
    clean('town'),
  ]);
  final town =
      townCandidate.isNotEmpty &&
          cityName.isNotEmpty &&
          townCandidate.toLowerCase() != cityName.toLowerCase()
      ? townCandidate
      : null;
  final countryName = clean('country');
  final countryCode = clean('country_code').toUpperCase();
  if (cityName.isEmpty &&
      (town == null || town.isEmpty) &&
      countryName.isEmpty) {
    return null;
  }

  final nearest = nearestLocalWorldCity(latitude, longitude);
  final landmarkCityId =
      nearest != null && nearest.distanceKm <= kLandmarkCityMaxKm
      ? nearest.city.id
      : null;
  final name = cityName.isNotEmpty ? cityName : (town ?? 'Your location');
  final idStem = _slug(town ?? name);
  final idCountry = countryCode.isEmpty ? 'xx' : countryCode.toLowerCase();
  return WorldCity(
    id: 'place-$idCountry-${idStem.isEmpty ? 'local' : idStem}',
    name: name,
    town: town,
    countryCode: countryCode,
    countryName: countryName,
    latitude: latitude,
    longitude: longitude,
    timeZone: nearest?.city.timeZone ?? 'UTC',
    landmarkCityId: landmarkCityId,
  );
}

({WorldCity city, double distanceKm})? nearestLocalWorldCity(
  double latitude,
  double longitude,
) {
  WorldCity? best;
  var bestDistance = double.infinity;
  for (final city in localWorldCities) {
    final distance = haversineKm(
      latitude,
      longitude,
      city.latitude,
      city.longitude,
    );
    if (distance < bestDistance) {
      bestDistance = distance;
      best = city;
    }
  }
  if (best == null) return null;
  return (city: best, distanceKm: bestDistance);
}

String _firstNonEmpty(List<String> values) {
  for (final value in values) {
    if (value.trim().isNotEmpty) return value.trim();
  }
  return '';
}

String _slug(String value) {
  return value
      .toLowerCase()
      .replaceAll(RegExp(r'[^\w]+'), '-')
      .replaceAll(RegExp(r'^-+|-+$'), '');
}

double haversineKm(double lat1, double lon1, double lat2, double lon2) {
  const earthRadiusKm = 6371.0;
  final dLat = _radians(lat2 - lat1);
  final dLon = _radians(lon2 - lon1);
  final sinLat = math.sin(dLat / 2);
  final sinLon = math.sin(dLon / 2);
  final a =
      sinLat * sinLat +
      math.cos(_radians(lat1)) * math.cos(_radians(lat2)) * sinLon * sinLon;
  return 2 * earthRadiusKm * math.asin(math.min(1, math.sqrt(a)));
}

double _radians(double degrees) => degrees * math.pi / 180;
