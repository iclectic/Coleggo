import 'package:coleggo/data/services/device_location_service.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('DeviceLocationResult exposes ok and failure states', () {
    const ok = DeviceLocationResult.ok(
      DeviceLocationFix(latitude: 52.52, longitude: 13.405),
    );
    expect(ok.isOk, isTrue);
    expect(ok.fix?.latitude, 52.52);
    expect(ok.failure, isNull);

    const denied = DeviceLocationResult.fail(
      DeviceLocationFailure.permissionDenied,
    );
    expect(denied.isOk, isFalse);
    expect(denied.failure, DeviceLocationFailure.permissionDenied);
  });
}
