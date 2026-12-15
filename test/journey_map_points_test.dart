import 'package:coleggo/data/models/location_share_pin.dart';
import 'package:coleggo/data/models/world_city.dart';
import 'package:coleggo/features/places/journey_map_points.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';

void main() {
  const berlin = WorldCity(
    id: 'de-berlin',
    name: 'Berlin',
    countryCode: 'DE',
    countryName: 'Germany',
    latitude: 52.52,
    longitude: 13.405,
    timeZone: 'Europe/Berlin',
  );

  test('buildJourneyMapPoints always includes the preferred city centre', () {
    final points = buildJourneyMapPoints(city: berlin);
    expect(points, hasLength(1));
    expect(points.first.latitude, 52.52);
    expect(points.first.longitude, 13.405);
  });

  test('buildJourneyMapPoints includes pickup, worksite, device and peer pins',
      () {
    final points = buildJourneyMapPoints(
      city: berlin,
      devicePoint: const LatLng(52.53, 13.41),
      meetingPlaceLatitude: 52.525,
      meetingPlaceLongitude: 13.369,
      worksiteLatitude: 52.51,
      worksiteLongitude: 13.39,
      pins: const [
        LocationSharePin(
          profileId: 'p1',
          firstName: 'Alex',
          initials: 'A',
          approxLatitude: 52.515,
          approxLongitude: 13.4,
          sharedAt: null,
          isMe: false,
        ),
      ],
    );
    expect(points, hasLength(5));
    expect(points.map((p) => p.latitude).toList(), containsAll([
      52.52,
      52.53,
      52.525,
      52.51,
      52.515,
    ]));
  });
}
