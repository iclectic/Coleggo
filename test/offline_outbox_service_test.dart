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
}
