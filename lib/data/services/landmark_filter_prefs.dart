import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Persists the last city-map landmark filter per preferred city.
class LandmarkFilterPrefs {
  LandmarkFilterPrefs(this._preferences);

  final SharedPreferences _preferences;
  static const prefsKey = 'coleggo_map_landmark_filter_v1';

  String load(String cityId) {
    final needle = cityId.trim();
    if (needle.isEmpty) return '';
    final map = _readAll();
    return map[needle]?.trim() ?? '';
  }

  Future<void> save({
    required String cityId,
    required String query,
  }) async {
    final needle = cityId.trim();
    if (needle.isEmpty) return;
    final map = _readAll();
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      map.remove(needle);
    } else {
      map[needle] = trimmed;
    }
    if (map.isEmpty) {
      await _preferences.remove(prefsKey);
      return;
    }
    await _preferences.setString(prefsKey, jsonEncode(map));
  }

  /// Drop the persisted landmark filter for [cityId].
  Future<void> clear(String cityId) => save(cityId: cityId, query: '');

  Map<String, String> _readAll() {
    final raw = _preferences.getString(prefsKey);
    if (raw == null || raw.isEmpty) return {};
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map) return {};
      final out = <String, String>{};
      decoded.forEach((key, value) {
        if (key is! String || key.isEmpty) return;
        if (value is! String) return;
        final trimmed = value.trim();
        if (trimmed.isEmpty) return;
        out[key] = trimmed;
      });
      return out;
    } on FormatException {
      return {};
    }
  }
}
