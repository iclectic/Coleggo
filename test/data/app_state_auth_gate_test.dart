import 'package:coleggo/data/models/app_state.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('AppState accountSignedIn gate', () {
    test('persists accountSignedIn in current schema', () {
      const state = AppState(
        onboardingComplete: true,
        selectedWorkplaceId: 'northstar',
        selectedWorksiteId: 'central',
        accountSignedIn: true,
      );

      final restored = AppState.fromJson(state.toJson());

      expect(restored.accountSignedIn, isTrue);
      expect(state.toJson()['schemaVersion'], 6);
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

    test('persists pending invitation codes in schema version 6', () {
      const state = AppState(
        onboardingComplete: true,
        selectedWorkplaceId: 'northstar',
        selectedWorksiteId: 'central',
        pendingInvitationCode: 'INVITE-9',
      );

      final restored = AppState.fromJson(state.toJson());

      expect(restored.pendingInvitationCode, 'INVITE-9');
      expect(state.toJson()['schemaVersion'], 6);
      expect(
        state.copyWith(clearPendingInvitation: true).pendingInvitationCode,
        isNull,
      );
    });
  });
}
