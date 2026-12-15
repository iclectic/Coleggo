/// Builds an external maps URL for a workplace destination.
/// Uses Google Maps text search so UK worksites resolve without embedded SDK
/// or home coordinates. Prefer public worksite names only.
Uri buildWorksiteMapsUri({
  required String worksiteName,
  String? workplaceName,
}) {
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
