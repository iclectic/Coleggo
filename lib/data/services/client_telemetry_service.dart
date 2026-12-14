import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'backend_api_client.dart';

/// Mock attestation modes for pilot diagnostics (real Play Integrity deferred).
enum MockAttestationMode {
  verified,
  rejected,
  omitted,
}

extension MockAttestationModeX on MockAttestationMode {
  String get label => switch (this) {
        MockAttestationMode.verified => 'mock-ok (verified)',
        MockAttestationMode.rejected => 'mock-fail (rejected)',
        MockAttestationMode.omitted => 'omit header (unverified)',
      };

  String? get headerValue => switch (this) {
        MockAttestationMode.verified => 'mock-ok',
        MockAttestationMode.rejected => 'mock-fail',
        MockAttestationMode.omitted => null,
      };
}

/// Posts Flutter crashes and diagnostics to the pilot telemetry API.
class ClientTelemetryService {
  ClientTelemetryService(this._client, this._preferences);

  final BackendApiClient _client;
  final SharedPreferences _preferences;
  static const _prefsKey = 'coleggo_mock_attestation_mode';

  MockAttestationMode get attestationMode {
    final raw = _preferences.getString(_prefsKey);
    if (raw == null || raw.isEmpty) return MockAttestationMode.verified;
    return MockAttestationMode.values.firstWhere(
      (mode) => mode.name == raw,
      orElse: () => MockAttestationMode.verified,
    );
  }

  Future<void> setAttestationMode(MockAttestationMode mode) async {
    await _preferences.setString(_prefsKey, mode.name);
  }

  /// Returns false when the post is rejected (for example mock-fail attestation).
  Future<bool> report({
    required String kind,
    required String message,
    String? stack,
    String? platform,
    String? appVersion,
    Map<String, Object?>? metadata,
  }) async {
    try {
      final header = attestationMode.headerValue;
      final normalisedPlatform = _normalisePlatform(platform);
      await _client.post<Map<String, dynamic>>(
        '/telemetry/events',
        data: {
          'kind': kind,
          'message': message,
          if (stack != null) 'stack': stack,
          if (normalisedPlatform != null) 'platform': normalisedPlatform,
          if (appVersion != null) 'appVersion': appVersion,
          if (metadata != null) 'metadata': metadata,
        },
        headers: header == null
            ? null
            : {'X-Coleggo-Attestation': header},
      );
      return true;
    } on DioException catch (error) {
      if (kDebugMode) {
        print('Telemetry post failed: ${error.message}');
      }
      return false;
    } on Object catch (error) {
      if (kDebugMode) {
        print('Telemetry post failed: $error');
      }
      return false;
    }
  }

  /// Align Flutter TargetPlatform names with backend TelemetryPlatform.
  static String? _normalisePlatform(String? raw) {
    if (raw == null || raw.trim().isEmpty) return null;
    final value = raw.trim().toLowerCase();
    return switch (value) {
      'android' => 'android',
      'ios' || 'iphone' || 'ipad' => 'ios',
      'web' => 'web',
      'mock' || 'flutter-test' => 'mock',
      'linux' => 'linux',
      'macos' => 'macos',
      'windows' => 'windows',
      _ => 'other',
    };
  }
}
