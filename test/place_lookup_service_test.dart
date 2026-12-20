import 'package:coleggo/data/models/world_city.dart';
import 'package:coleggo/data/services/place_lookup_service.dart';
import 'package:coleggo/features/places/journey_map_points.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

void main() {
  test('parseNominatimReverse names town, city and country', () {
    final place = parseNominatimReverse(
      {
        'address': {
          'suburb': 'Solihull',
          'city': 'Birmingham',
          'country': 'United Kingdom',
          'country_code': 'gb',
        },
      },
      latitude: 52.4118,
      longitude: -1.7776,
    );
    expect(place, isNotNull);
    expect(place!.town, 'Solihull');
    expect(place.name, 'Birmingham');
    expect(place.countryName, 'United Kingdom');
    expect(place.displayLabel, 'Solihull, Birmingham, United Kingdom');
    expect(place.landmarkCityId, 'gb-birmingham');
    expect(landmarkCityIdFor(place), 'gb-birmingham');
  });

  test('parseNominatimReverse works outside the curated catalogue', () {
    final place = parseNominatimReverse(
      {
        'address': {'city': 'Accra', 'country': 'Ghana', 'country_code': 'gh'},
      },
      latitude: 5.6037,
      longitude: -0.187,
    );
    expect(place?.displayLabel, 'Accra, Ghana');
    expect(place?.landmarkCityId, isNull);
    expect(landmarkCityIdFor(place!), isNull);
  });

  test(
    'fallbackResolvedPlace stays on the device when no curated city is near',
    () {
      final place = fallbackResolvedPlace(latitude: 5.6037, longitude: -0.187);
      expect(place.id, 'device-local');
      expect(place.latitude, 5.6037);
      expect(place.displayLabel, 'Your location');
    },
  );

  test('fallbackResolvedPlace uses a nearby curated city', () {
    final place = fallbackResolvedPlace(latitude: 52.52, longitude: 13.405);
    expect(place.id, 'de-berlin');
    expect(place.displayLabel, 'Berlin, Germany');
  });

  test('camera fit drops a distant saved city centre', () {
    expect(
      shouldIncludePreferredCityCentreInCameraFit(distanceFromDeviceKm: 12),
      isTrue,
    );
    expect(
      shouldIncludePreferredCityCentreInCameraFit(distanceFromDeviceKm: 120),
      isFalse,
    );
    const accra = WorldCity(
      id: 'place-gh-accra',
      name: 'Accra',
      countryCode: 'GH',
      countryName: 'Ghana',
      latitude: 5.6037,
      longitude: -0.187,
      timeZone: 'UTC',
    );
    final points = buildJourneyMapPoints(
      city: accra,
      devicePoint: const LatLng(5.6037, -0.187),
      includeCityCentre: false,
    );
    expect(points, hasLength(1));
    expect(points.single.latitude, 5.6037);
  });
}
