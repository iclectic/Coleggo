import 'package:coleggo/core/utils/home_area.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('home area validation accepts towns and rejects street addresses', () {
    expect(homeAreaValidationError('East Legon'), isNull);
    expect(normaliseHomeArea('  East   Legon '), 'East Legon');
    expect(homeAreaValidationError('12 High Street'), isNotNull);
    expect(homeAreaValidationError(''), isNotNull);
  });
}
