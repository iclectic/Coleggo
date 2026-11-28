import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

enum OutboxOperationType {
  confirmAttendance,
  cancelJourney,
  selectBackup,
  nominateBackupDriver,
  sendMessage,
  joinCircle,
  pauseCircle,
  resumeCircle,
  pauseParticipation,
  leaveCircle,
  updateCircleDetails,
  applyCostShare,
}

/// Flush outcome for one outbox entry.
enum OutboxFlushOutcome { flushed, retry, discarded }

class OutboxEntry {
  const OutboxEntry({
    required this.id,
    required this.type,
    required this.payload,
    required this.idempotencyKey,
    required this.createdAt,
  });

  final String id;
  final OutboxOperationType type;
  final Map<String, dynamic> payload;
  final String idempotencyKey;
  final DateTime createdAt;

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type.name,
        'payload': payload,
        'idempotencyKey': idempotencyKey,
        'createdAt': createdAt.toIso8601String(),
      };

  factory OutboxEntry.fromJson(Map<String, dynamic> json) => OutboxEntry(
        id: json['id'] as String,
        type: OutboxOperationType.values.byName(json['type'] as String),
        payload: Map<String, dynamic>.from(json['payload'] as Map),
        idempotencyKey: json['idempotencyKey'] as String,
        createdAt: DateTime.parse(json['createdAt'] as String),
      );
}

/// SharedPreferences-backed outbox for journey, messaging and organiser writes.
/// Conflict rule: server state wins; 404/409 discards the entry; replay uses Idempotency-Key.
class OfflineOutboxService {
  OfflineOutboxService(this._preferences);

  static const _key = 'coleggo_offline_outbox_v2';
  static const _legacyKey = 'coleggo_offline_outbox_v1';
  final SharedPreferences _preferences;

  List<OutboxEntry> pending() {
    final encoded =
        _preferences.getString(_key) ?? _preferences.getString(_legacyKey);
    if (encoded == null || encoded.isEmpty) return const [];
    try {
      final list = jsonDecode(encoded) as List<dynamic>;
      return list
          .cast<Map<String, dynamic>>()
          .map(OutboxEntry.fromJson)
          .toList();
    } on Object {
      return const [];
    }
  }

  int pendingCount() => pending().length;

  Future<void> _persist(List<OutboxEntry> next) async {
    await _preferences.setString(
      _key,
      jsonEncode(next.map((item) => item.toJson()).toList()),
    );
    await _preferences.remove(_legacyKey);
  }

  Future<void> enqueue(OutboxEntry entry) async {
    await _persist([...pending(), entry]);
  }

  Future<void> remove(String id) async {
    await _persist(pending().where((item) => item.id != id).toList());
  }

  Future<void> clear() async {
    await _preferences.remove(_key);
    await _preferences.remove(_legacyKey);
  }
}
