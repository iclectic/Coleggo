import 'package:coleggo/core/utils/city_maps.dart';
import 'package:coleggo/data/models/world_city.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('buildCityMapsUri centres on the city label and coordinates', () {
    final uri = buildCityMapsUri(
      latitude: 52.52,
      longitude: 13.405,
      label: 'Berlin',
    );
    expect(uri.host, 'www.google.com');
    expect(uri.path, '/maps/search/');
    expect(uri.queryParameters['query'], 'Berlin@52.52,13.405');
  });

  test('WorldCity parses nearest-city JSON with distance', () {
    final city = WorldCity.fromJson({
      'id': 'de-berlin',
      'name': 'Berlin',
      'countryCode': 'DE',
      'countryName': 'Germany',
      'latitude': 52.52,
      'longitude': 13.405,
      'timeZone': 'Europe/Berlin',
      'distanceKm': 1.2,
    });
    expect(city.displayLabel, 'Berlin, Germany');
    expect(city.distanceKm, 1.2);
  });
}
