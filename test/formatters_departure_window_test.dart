import 'package:flutter_test/flutter_test.dart';

import 'package:coleggo/core/utils/formatters.dart';

void main() {
  test('formats and parses Circle departure windows', () {
    expect(formatDepartureWindow(7 * 60 + 5, 7 * 60 + 20), '07:05-07:20');
    final parsed = parseDepartureWindow('07:05-07:20');
    expect(parsed?.start, 7 * 60 + 5);
    expect(parsed?.end, 7 * 60 + 20);
    expect(parseDepartureWindow('not-a-window'), isNull);
  });

  test('formats weekday labels including weekends', () {
    expect(formatDays({1, 6, 7}), 'Mon, Sat, Sun');
    expect(weekdayLabels[6], 'Sat');
    expect(weekdayLabels[7], 'Sun');
  });
}
