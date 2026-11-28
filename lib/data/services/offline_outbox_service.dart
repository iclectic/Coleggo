import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

enum OutboxOperationType { confirmAttendance, cancelJourney, selectBackup }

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

/// SharedPreferences-backed outbox for attendance/cancel/backup writes.
/// Conflict rule: server upsert wins; replay uses Idempotency-Key.
class OfflineOutboxService {
  OfflineOutboxService(this._preferences);

  static const _key = 'coleggo_offline_outbox_v1';
  final SharedPreferences _preferences;

  List<OutboxEntry> pending() {
    final encoded = _preferences.getString(_key);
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

  Future<void> enqueue(OutboxEntry entry) async {
    final next = [...pending(), entry];
    await _preferences.setString(
      _key,
      jsonEncode(next.map((item) => item.toJson()).toList()),
    );
  }

  Future<void> remove(String id) async {
    final next = pending().where((item) => item.id != id).toList();
    await _preferences.setString(
      _key,
      jsonEncode(next.map((item) => item.toJson()).toList()),
    );
  }

  Future<void> clear() async {
    await _preferences.remove(_key);
  }
}
