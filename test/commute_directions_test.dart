import 'package:coleggo/core/utils/commute_directions.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('builds driving directions from pickup landmark to worksite', () {
    final uri = buildCommuteDirectionsUri(
      originLatitude: 52.4144,
      originLongitude: -1.7559,
      originLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
    );
    expect(uri.host, 'www.google.com');
    expect(uri.path, '/maps/dir/');
    expect(uri.queryParameters['api'], '1');
    expect(uri.queryParameters['travelmode'], 'driving');
    expect(
      uri.queryParameters['origin'],
      contains('Solihull station entrance'),
    );
    expect(uri.queryParameters['origin'], contains('52.4144'));
    expect(
      uri.queryParameters['destination'],
      'Riverside Gate, Green Corridor',
    );
  });

  test('falls back to coordinate origin when label is blank', () {
    final uri = buildCommuteDirectionsUri(
      originLatitude: 51.5282,
      originLongitude: -0.1337,
      originLabel: '  ',
      worksiteName: 'Dockside Hub',
    );
    expect(uri.queryParameters['origin'], '51.5282,-0.1337');
    expect(uri.queryParameters['destination'], 'Dockside Hub');
  });

  test('uses worksite public coordinates as destination when present', () {
    final uri = buildCommuteDirectionsUri(
      originLatitude: 52.4144,
      originLongitude: -1.7559,
      originLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Campus',
      destinationLatitude: 52.4862,
      destinationLongitude: -1.8904,
    );
    expect(
      uri.queryParameters['destination'],
      'Riverside Campus@52.4862,-1.8904',
    );
  });
}
