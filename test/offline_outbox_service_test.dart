import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:coleggo/data/services/offline_outbox_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('enqueues and removes offline journey writes', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final outbox = OfflineOutboxService(prefs);

    await outbox.enqueue(
      OutboxEntry(
        id: '1',
        type: OutboxOperationType.confirmAttendance,
        payload: {'journeyId': 'j1', 'status': 'confirmed'},
        idempotencyKey: 'key-1',
        createdAt: DateTime.utc(2026, 11, 28),
      ),
    );
    expect(outbox.pending(), hasLength(1));
    await outbox.remove('1');
    expect(outbox.pending(), isEmpty);
  });

  test('migrates legacy v1 key and supports expanded operation types', () async {
    SharedPreferences.setMockInitialValues({
      'coleggo_offline_outbox_v1':
          '[{"id":"legacy","type":"cancelJourney","payload":{"journeyId":"j2","reason":"late"},"idempotencyKey":"legacy-key","createdAt":"2026-11-28T00:00:00.000Z"}]',
    });
    final prefs = await SharedPreferences.getInstance();
    final outbox = OfflineOutboxService(prefs);
    expect(outbox.pending(), hasLength(1));
    expect(outbox.pending().first.type, OutboxOperationType.cancelJourney);

    await outbox.enqueue(
      OutboxEntry(
        id: '2',
        type: OutboxOperationType.sendMessage,
        payload: {'circleId': 'c1', 'body': 'Running five minutes late'},
        idempotencyKey: 'msg-1',
        createdAt: DateTime.utc(2026, 11, 28, 1),
      ),
    );
    await outbox.enqueue(
      OutboxEntry(
        id: '3',
        type: OutboxOperationType.nominateBackupDriver,
        payload: {'circleId': 'c1', 'profileId': 'p2'},
        idempotencyKey: 'backup-1',
        createdAt: DateTime.utc(2026, 11, 28, 2),
      ),
    );
    expect(outbox.pendingCount(), 3);
    expect(prefs.containsKey('coleggo_offline_outbox_v2'), isTrue);
    expect(prefs.containsKey('coleggo_offline_outbox_v1'), isFalse);
  });
}
