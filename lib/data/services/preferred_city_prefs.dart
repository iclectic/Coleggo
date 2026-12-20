import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../models/world_city.dart';

/// Persists the user's preferred map-framing city on this device.
class PreferredCityPrefs {
  PreferredCityPrefs(this._preferences);

  final SharedPreferences _preferences;
  static const _prefsKey = 'coleggo_preferred_world_city_v1';

  /// True when a preferred map place has been saved on this device.
  bool get hasSavedCity => load() != null;

  WorldCity? load() {
    final raw = _preferences.getString(_prefsKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map<String, dynamic>) return null;
      final city = WorldCity.fromJson(decoded);
      if (city.id.isEmpty || city.name.isEmpty) return null;
      return city;
    } on FormatException {
      return null;
    }
  }

  Future<void> save(WorldCity city) async {
    await _preferences.setString(_prefsKey, jsonEncode(city.toJson()));
  }
}
