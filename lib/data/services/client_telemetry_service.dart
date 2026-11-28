import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import 'backend_api_client.dart';

/// Posts Flutter crashes and diagnostics to the pilot telemetry API.
class ClientTelemetryService {
  ClientTelemetryService(this._client);

  final BackendApiClient _client;
  static const attestationHeader = 'mock-ok';

  Future<void> report({
    required String kind,
    required String message,
    String? stack,
    String? platform,
    String? appVersion,
    Map<String, Object?>? metadata,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/telemetry/events',
        data: {
          'kind': kind,
          'message': message,
          if (stack != null) 'stack': stack,
          if (platform != null) 'platform': platform,
          if (appVersion != null) 'appVersion': appVersion,
          if (metadata != null) 'metadata': metadata,
        },
        headers: {'X-Coleggo-Attestation': attestationHeader},
      );
    } on DioException catch (error) {
      if (kDebugMode) {
        print('Telemetry post failed: ${error.message}');
      }
    } on Object catch (error) {
      if (kDebugMode) {
        print('Telemetry post failed: $error');
      }
    }
  }
}
