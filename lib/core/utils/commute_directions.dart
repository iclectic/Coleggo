import 'worksite_maps.dart';

/// Builds a Google Maps driving-directions URL from a public pickup landmark
/// to the shared worksite. Suggested route only; not live traffic tracking.
Uri buildCommuteDirectionsUri({
  required double originLatitude,
  required double originLongitude,
  required String worksiteName,
  String? workplaceName,
  String? originLabel,
  double? destinationLatitude,
  double? destinationLongitude,
}) {
  final origin = originLabel == null || originLabel.trim().isEmpty
      ? '$originLatitude,$originLongitude'
      : '${originLabel.trim()}@$originLatitude,$originLongitude';
  final destination = destinationLatitude != null && destinationLongitude != null
      ? buildWorksiteMapsUri(
          worksiteName: worksiteName,
          workplaceName: workplaceName,
          latitude: destinationLatitude,
          longitude: destinationLongitude,
        ).queryParameters['query']!
      : buildWorksiteMapsUri(
          worksiteName: worksiteName,
          workplaceName: workplaceName,
        ).queryParameters['query']!;
  return Uri.https(
    'www.google.com',
    '/maps/dir/',
    <String, String>{
      'api': '1',
      'origin': origin,
      'destination': destination,
      'travelmode': 'driving',
    },
  );
}
