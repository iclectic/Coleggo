import 'package:shared_preferences/shared_preferences.dart';

/// Remembers a Keep decision for a preferred-city / nearer-city pair.
class CityMismatchDismissPrefs {
  CityMismatchDismissPrefs(this._preferences);

  final SharedPreferences _preferences;
  static const prefsKey = 'coleggo_city_mismatch_dismiss_v1';

  /// Returns the dismissed nearer city id for [preferredCityId], if any.
  String? loadDismissedNearerId(String preferredCityId) {
    final needle = preferredCityId.trim();
    if (needle.isEmpty) return null;
    final raw = _preferences.getString(prefsKey)?.trim();
    if (raw == null || raw.isEmpty) return null;
    final parts = raw.split('|');
    if (parts.length != 2) return null;
    if (parts[0] != needle) return null;
    final nearer = parts[1].trim();
    return nearer.isEmpty ? null : nearer;
  }

  Future<void> dismiss({
    required String preferredCityId,
    required String nearerCityId,
  }) async {
    final preferred = preferredCityId.trim();
    final nearer = nearerCityId.trim();
    if (preferred.isEmpty || nearer.isEmpty) return;
    await _preferences.setString(prefsKey, '$preferred|$nearer');
  }

  Future<void> clear() async {
    await _preferences.remove(prefsKey);
  }
}
