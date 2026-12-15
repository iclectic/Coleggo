import 'package:coleggo/core/utils/pickup_maps.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('builds a Google Maps search URL for a public landmark', () {
    final uri = buildPickupMapsUri(
      latitude: 52.4144,
      longitude: -1.7559,
      label: 'Solihull station entrance',
    );
    expect(uri.host, 'www.google.com');
    expect(uri.path, '/maps/search/');
    expect(uri.queryParameters['api'], '1');
    expect(uri.queryParameters['query'], contains('Solihull station entrance'));
    expect(uri.queryParameters['query'], contains('52.4144'));
    expect(uri.queryParameters['query'], contains('-1.7559'));
  });

  test('falls back to coordinates when label is blank', () {
    final uri = buildPickupMapsUri(
      latitude: 51.5282,
      longitude: -0.1337,
      label: '  ',
    );
    expect(uri.queryParameters['query'], '51.5282,-0.1337');
  });
}
