import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:coleggo/data/services/backend_api_client.dart';
import 'package:coleggo/data/services/client_telemetry_service.dart';
import 'package:coleggo/data/services/token_storage_service.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('persists mock attestation mode for pilot diagnostics', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final service = ClientTelemetryService(
      BackendApiClient(
        tokenStorage: const TokenStorageService(FlutterSecureStorage()),
      ),
      prefs,
    );

    expect(service.attestationMode, MockAttestationMode.verified);
    expect(service.attestationMode.headerValue, 'mock-ok');

    await service.setAttestationMode(MockAttestationMode.rejected);
    expect(service.attestationMode, MockAttestationMode.rejected);
    expect(service.attestationMode.headerValue, 'mock-fail');

    await service.setAttestationMode(MockAttestationMode.omitted);
    expect(service.attestationMode.headerValue, isNull);
  });
}
