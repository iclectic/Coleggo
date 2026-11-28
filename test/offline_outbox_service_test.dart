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
    await outbox.enqueue(
      OutboxEntry(
        id: '4',
        type: OutboxOperationType.pauseParticipation,
        payload: {'circleId': 'c1', 'profileId': 'p1', 'paused': true},
        idempotencyKey: 'pause-1',
        createdAt: DateTime.utc(2026, 11, 28, 3),
      ),
    );
    await outbox.enqueue(
      OutboxEntry(
        id: '5',
        type: OutboxOperationType.leaveCircle,
        payload: {'circleId': 'c1', 'profileId': 'p1'},
        idempotencyKey: 'leave-1',
        createdAt: DateTime.utc(2026, 11, 28, 4),
      ),
    );
    await outbox.enqueue(
      OutboxEntry(
        id: '6',
        type: OutboxOperationType.updateCircleDetails,
        payload: {
          'circleId': 'c1',
          'seats': 4,
          'departureWindow': '22:00-06:00',
        },
        idempotencyKey: 'patch-1',
        createdAt: DateTime.utc(2026, 11, 28, 5),
      ),
    );
    await outbox.enqueue(
      OutboxEntry(
        id: '7',
        type: OutboxOperationType.applyCostShare,
        payload: {
          'circleId': 'c1',
          'corridorBand': 'long',
          'clear': false,
          'amountPence': 400,
        },
        idempotencyKey: 'cost-1',
        createdAt: DateTime.utc(2026, 11, 28, 6),
      ),
    );
    expect(outbox.pendingCount(), 7);
    expect(prefs.containsKey('coleggo_offline_outbox_v2'), isTrue);
    expect(prefs.containsKey('coleggo_offline_outbox_v1'), isFalse);
  });
}
