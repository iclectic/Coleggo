import 'package:latlong2/latlong.dart';

import '../../data/models/location_share_pin.dart';
import '../../data/models/world_city.dart';

/// Collects map centres for the city map camera fit.
List<LatLng> buildJourneyMapPoints({
  required WorldCity city,
  LatLng? devicePoint,
  double? meetingPlaceLatitude,
  double? meetingPlaceLongitude,
  double? worksiteLatitude,
  double? worksiteLongitude,
  List<LocationSharePin> pins = const [],
}) {
  return <LatLng>[
    LatLng(city.latitude, city.longitude),
    ?devicePoint,
    if (meetingPlaceLatitude != null && meetingPlaceLongitude != null)
      LatLng(meetingPlaceLatitude, meetingPlaceLongitude),
    if (worksiteLatitude != null && worksiteLongitude != null)
      LatLng(worksiteLatitude, worksiteLongitude),
    ...pins.map(
      (pin) => LatLng(pin.approxLatitude, pin.approxLongitude),
    ),
  ];
}
