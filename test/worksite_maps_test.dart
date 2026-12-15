import 'package:coleggo/core/utils/worksite_maps.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('builds a Google Maps search URL for worksite and workplace', () {
    final uri = buildWorksiteMapsUri(
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
    );
    expect(uri.host, 'www.google.com');
    expect(uri.path, '/maps/search/');
    expect(uri.queryParameters['api'], '1');
    expect(uri.queryParameters['query'], 'Riverside Gate, Green Corridor');
  });

  test('uses worksite alone when workplace is blank', () {
    final uri = buildWorksiteMapsUri(
      worksiteName: 'Dockside Hub',
      workplaceName: '  ',
    );
    expect(uri.queryParameters['query'], 'Dockside Hub');
  });

  test('avoids duplicating workplace when already in worksite name', () {
    final uri = buildWorksiteMapsUri(
      worksiteName: 'Green Corridor Riverside Gate',
      workplaceName: 'Green Corridor',
    );
    expect(uri.queryParameters['query'], 'Green Corridor Riverside Gate');
  });

  test('prefers public worksite coordinates when present', () {
    final uri = buildWorksiteMapsUri(
      worksiteName: 'Riverside Campus',
      workplaceName: 'Green Corridor',
      latitude: 52.4862,
      longitude: -1.8904,
    );
    expect(uri.queryParameters['query'], 'Riverside Campus@52.4862,-1.8904');
  });
}
