import 'package:coleggo/data/models/app_state.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('AppState accountSignedIn gate', () {
    test('persists accountSignedIn in schema version 5', () {
      const state = AppState(
        onboardingComplete: true,
        selectedWorkplaceId: 'northstar',
        selectedWorksiteId: 'central',
        accountSignedIn: true,
      );

      final restored = AppState.fromJson(state.toJson());

      expect(restored.accountSignedIn, isTrue);
      expect(state.toJson()['schemaVersion'], 5);
    });

    test('backfills accountSignedIn from legacy verified sessions', () {
      final restored = AppState.fromJson({
        'schemaVersion': 4,
        'onboardingComplete': true,
        'workplaceVerified': true,
        'workEmail': 'asha@northstar.example',
      });

      expect(restored.accountSignedIn, isTrue);
    });

    test('keeps explicit false when schema version is 5', () {
      final restored = AppState.fromJson({
        'schemaVersion': 5,
        'onboardingComplete': true,
        'accountSignedIn': false,
        'workplaceVerified': false,
      });

      expect(restored.accountSignedIn, isFalse);
    });
  });
}
