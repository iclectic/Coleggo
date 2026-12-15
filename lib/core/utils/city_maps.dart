/// Builds an external maps URL centred on a curated city.
/// Uses Google Maps search so it works worldwide without an embedded SDK.
Uri buildCityMapsUri({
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
