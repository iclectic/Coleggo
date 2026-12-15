/// Builds an external maps URL for a curated public pickup landmark.
/// Uses Google Maps search so it works in the UK and worldwide without an embedded SDK.
Uri buildPickupMapsUri({
  required double latitude,
  required double longitude,
  String? label,
}) {
  final query = label == null || label.trim().isEmpty
      ? '$latitude,$longitude'
      : '${label.trim()}@$latitude,$longitude';
  return Uri.https(
    'www.google.com',
    '/maps/search/',
    <String, String>{
      'api': '1',
      'query': query,
    },
  );
}
