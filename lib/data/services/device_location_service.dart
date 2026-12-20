import 'package:geolocator/geolocator.dart';

/// One-shot device location for journey opt-in shares and city framing.
/// Never starts continuous background tracking.
class DeviceLocationFix {
  const DeviceLocationFix({required this.latitude, required this.longitude});

  final double latitude;
  final double longitude;
}

enum DeviceLocationFailure {
  serviceDisabled,
  permissionDenied,
  permissionDeniedForever,
  unavailable,
}

class DeviceLocationResult {
  const DeviceLocationResult._({this.fix, this.failure});

  const DeviceLocationResult.ok(DeviceLocationFix fix) : this._(fix: fix);

  const DeviceLocationResult.fail(DeviceLocationFailure failure)
    : this._(failure: failure);

  final DeviceLocationFix? fix;
  final DeviceLocationFailure? failure;

  bool get isOk => fix != null;
}

class DeviceLocationService {
  /// Requests when-in-use permission and returns a single position if allowed.
  Future<DeviceLocationResult> readCurrentFix() async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      return const DeviceLocationResult.fail(
        DeviceLocationFailure.serviceDisabled,
      );
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied) {
      return const DeviceLocationResult.fail(
        DeviceLocationFailure.permissionDenied,
      );
    }
    if (permission == LocationPermission.deniedForever) {
      return const DeviceLocationResult.fail(
        DeviceLocationFailure.permissionDeniedForever,
      );
    }

    try {
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 12),
        ),
      );
      return DeviceLocationResult.ok(
        DeviceLocationFix(
          latitude: position.latitude,
          longitude: position.longitude,
        ),
      );
    } on Exception {
      return const DeviceLocationResult.fail(DeviceLocationFailure.unavailable);
    }
  }

  /// Foreground position updates while a map screen is open.
  ///
  /// Does not start background tracking. Callers must cancel the subscription.
  Stream<DeviceLocationFix> watchFixes() {
    return Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.medium,
        distanceFilter: 25,
      ),
    ).map(
      (position) => DeviceLocationFix(
        latitude: position.latitude,
        longitude: position.longitude,
      ),
    );
  }
}
