import 'package:latlong2/latlong.dart';

import '../../data/models/location_share_pin.dart';
import '../../data/models/meeting_place.dart';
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
  List<MeetingPlaceSuggestion> curatedPlaces = const [],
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
    ...curatedPlaces.map(
      (place) => LatLng(place.approxLatitude, place.approxLongitude),
    ),
  ];
}

/// Prefer catalogue landmarks that are not the same pin as the agreed journey pickup.
List<MeetingPlaceSuggestion> filterCuratedPlacesForMap({
  required List<MeetingPlaceSuggestion> places,
  double? agreedLatitude,
  double? agreedLongitude,
  String? agreedPlaceId,
  String? highlightedPlaceId,
}) {
  return places.where((place) {
    if (highlightedPlaceId != null &&
        highlightedPlaceId.isNotEmpty &&
        place.id == highlightedPlaceId) {
      return false;
    }
    if (agreedPlaceId != null &&
        agreedPlaceId.isNotEmpty &&
        place.id == agreedPlaceId) {
      return false;
    }
    if (agreedLatitude == null || agreedLongitude == null) return true;
    final sameLat =
        (place.approxLatitude - agreedLatitude).abs() < 0.00005;
    final sameLng =
        (place.approxLongitude - agreedLongitude).abs() < 0.00005;
    return !(sameLat && sameLng);
  }).toList();
}

/// Resolve the Circle meeting-point landmark to highlight on the city map.
MeetingPlaceSuggestion? resolveHighlightedMeetingPlace({
  required List<MeetingPlaceSuggestion> places,
  String? placeId,
  String? label,
  double? latitude,
  double? longitude,
}) {
  if (placeId != null && placeId.isNotEmpty) {
    for (final place in places) {
      if (place.id == placeId) return place;
    }
  }
  if (latitude != null && longitude != null) {
    for (final place in places) {
      final sameLat = (place.approxLatitude - latitude).abs() < 0.00005;
      final sameLng = (place.approxLongitude - longitude).abs() < 0.00005;
      if (sameLat && sameLng) return place;
    }
    final fallbackLabel = (label ?? '').trim();
    if (fallbackLabel.isNotEmpty) {
      return MeetingPlaceSuggestion(
        id: placeId ?? 'circle-meeting',
        label: fallbackLabel,
        locality: 'Meeting point',
        approxLatitude: latitude,
        approxLongitude: longitude,
      );
    }
  }
  return null;
}
