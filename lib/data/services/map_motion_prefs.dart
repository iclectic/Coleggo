import 'package:shared_preferences/shared_preferences.dart';

/// Device-local preference to reduce city-map pin motion.
class MapMotionPrefs {
  MapMotionPrefs(this._preferences);

  final SharedPreferences _preferences;
  static const prefsKey = 'coleggo_reduce_map_motion_v1';

  bool load() => _preferences.getBool(prefsKey) ?? false;

  Future<void> save(bool reduceMotion) async {
    await _preferences.setBool(prefsKey, reduceMotion);
  }
}
