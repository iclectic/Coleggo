import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../models/world_city.dart';
import '../../features/places/journey_map_points.dart';

/// Whether changing preferred city should clear that city's persisted camera.
///
/// Clears only when the preferred city id actually changes, so re-saving the
/// same city keeps the remembered overview.
bool shouldClearPersistedMapCameraOnPreferredCityChange({
  required String previousCityId,
  required String nextCityId,
}) {
  final previous = previousCityId.trim();
  final next = nextCityId.trim();
  if (previous.isEmpty || next.isEmpty) return false;
  return previous != next;
}

/// Snapshot of city-map local state cleared when preferred city changes.
typedef ClearedCityMapLocalState = ({
  String cityId,
  String filterQuery,
  RememberedMapCamera? camera,
});

/// Build a cleared city-map local state snapshot for undo.
ClearedCityMapLocalState clearedCityMapLocalState({
  required String cityId,
  required String filterQuery,
  RememberedMapCamera? camera,
}) =>
    (
      cityId: cityId,
      filterQuery: filterQuery,
      camera: camera,
    );

/// Undo payload for a preferred city switch, including cleared local map state.
typedef PreferredCityChangeUndo = ({
  WorldCity previousCity,
  ClearedCityMapLocalState clearedLocalMapState,
});

/// Build a preferred city switch undo payload.
PreferredCityChangeUndo preferredCityChangeUndo({
  required WorldCity previousCity,
  required ClearedCityMapLocalState clearedLocalMapState,
}) =>
    (
      previousCity: previousCity,
      clearedLocalMapState: clearedLocalMapState,
    );

/// Whether the cleared snapshot has anything worth restoring.
bool shouldOfferPreferredCityClearUndo({
  required ClearedCityMapLocalState? snapshot,
}) {
  if (snapshot == null) return false;
  if (snapshot.filterQuery.trim().isNotEmpty) return true;
  return snapshot.camera != null;
}

/// Whether Undo should switch back to the previous preferred city.
bool shouldOfferPreferredCitySwitchUndo({
  required PreferredCityChangeUndo? undo,
}) =>
    undo != null;

/// Persists the last city-map camera per preferred city.
class MapCameraPrefs {
  MapCameraPrefs(this._preferences);

  final SharedPreferences _preferences;
  static const prefsKey = 'coleggo_map_camera_v1';

  RememberedMapCamera? load(String cityId) {
    final needle = cityId.trim();
    if (needle.isEmpty) return null;
    final map = _readAll();
    return map[needle];
  }

  Future<void> save({
    required String cityId,
    required RememberedMapCamera camera,
  }) async {
    final needle = cityId.trim();
    if (needle.isEmpty) return;
    final map = _readAll();
    map[needle] = camera;
    await _preferences.setString(
      prefsKey,
      jsonEncode({
        for (final entry in map.entries)
          entry.key: encodeRememberedMapCamera(entry.value),
      }),
    );
  }

  Future<void> clear(String cityId) async {
    final needle = cityId.trim();
    if (needle.isEmpty) return;
    final map = _readAll();
    if (!map.containsKey(needle)) return;
    map.remove(needle);
    if (map.isEmpty) {
      await _preferences.remove(prefsKey);
      return;
    }
    await _preferences.setString(
      prefsKey,
      jsonEncode({
        for (final entry in map.entries)
          entry.key: encodeRememberedMapCamera(entry.value),
      }),
    );
  }

  Map<String, RememberedMapCamera> _readAll() {
    final raw = _preferences.getString(prefsKey);
    if (raw == null || raw.isEmpty) return {};
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map) return {};
      final out = <String, RememberedMapCamera>{};
      decoded.forEach((key, value) {
        if (key is! String || key.isEmpty) return;
        final camera = decodeRememberedMapCamera(value);
        if (camera == null) return;
        out[key] = camera;
      });
      return out;
    } on FormatException {
      return {};
    }
  }
}
