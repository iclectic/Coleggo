/// Builds an external maps URL for a workplace destination.
/// Prefers public worksite coordinates when present; otherwise Google Maps
/// text search so UK worksites resolve without an embedded SDK or home coordinates.
Uri buildWorksiteMapsUri({
  required String worksiteName,
  String? workplaceName,
  double? latitude,
  double? longitude,
}) {
  if (latitude != null && longitude != null) {
    final label = worksiteName.trim();
    final query = label.isEmpty
        ? '$latitude,$longitude'
        : '$label@$latitude,$longitude';
    return Uri.https(
      'www.google.com',
      '/maps/search/',
      <String, String>{
        'api': '1',
        'query': query,
      },
    );
  }
  final site = worksiteName.trim();
  final workplace = workplaceName?.trim() ?? '';
  final query = workplace.isEmpty
      ? site
      : site.toLowerCase().contains(workplace.toLowerCase())
          ? site
          : '$site, $workplace';
  return Uri.https(
    'www.google.com',
    '/maps/search/',
    <String, String>{
      'api': '1',
      'query': query,
    },
  );
}
