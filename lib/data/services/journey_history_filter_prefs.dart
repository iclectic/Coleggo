import 'package:shared_preferences/shared_preferences.dart';

/// Persisted last-used journey history filters (state + Circle).
class JourneyHistoryFilterPrefs {
  JourneyHistoryFilterPrefs(this._preferences);

  static const stateKey = 'coleggo_journey_history_state_v1';
  static const circleKey = 'coleggo_journey_history_circle_v1';

  final SharedPreferences _preferences;

  String loadStateFilter() {
    final raw = _preferences.getString(stateKey)?.trim().toLowerCase();
    if (raw == 'completed' || raw == 'archived') return raw!;
    return 'all';
  }

  String? loadCircleId() {
    final raw = _preferences.getString(circleKey)?.trim();
    if (raw == null || raw.isEmpty || raw == 'all') return null;
    return raw;
  }

  Future<void> save({
    required String state,
    String? circleId,
  }) async {
    final normalisedState = switch (state.trim().toLowerCase()) {
      'completed' => 'completed',
      'archived' => 'archived',
      _ => 'all',
    };
    await _preferences.setString(stateKey, normalisedState);
    final normalisedCircle = circleId?.trim();
    if (normalisedCircle == null || normalisedCircle.isEmpty) {
      await _preferences.remove(circleKey);
    } else {
      await _preferences.setString(circleKey, normalisedCircle);
    }
  }
}

/// Named one-tap combo for journey history filters.
class JourneyHistoryFilterPreset {
  const JourneyHistoryFilterPreset({
    required this.id,
    required this.label,
    required this.state,
    this.circleId,
  });

  final String id;
  final String label;
  final String state;
  final String? circleId;

  bool matches({
    required String state,
    String? circleId,
  }) {
    final left = this.circleId?.trim();
    final right = circleId?.trim();
    final sameCircle =
        (left == null || left.isEmpty) && (right == null || right.isEmpty)
        || (left != null && right != null && left == right);
    return this.state == state && sameCircle;
  }
}

List<JourneyHistoryFilterPreset> buildJourneyHistoryFilterPresets({
  String? activeCircleId,
  String? activeCircleName,
}) {
  final presets = <JourneyHistoryFilterPreset>[
    const JourneyHistoryFilterPreset(
      id: 'all',
      label: 'All journeys',
      state: 'all',
    ),
    const JourneyHistoryFilterPreset(
      id: 'completed',
      label: 'Completed',
      state: 'completed',
    ),
    const JourneyHistoryFilterPreset(
      id: 'archived',
      label: 'Archived',
      state: 'archived',
    ),
  ];
  final circleId = activeCircleId?.trim();
  final circleName = activeCircleName?.trim();
  if (circleId != null && circleId.isNotEmpty) {
    final name =
        (circleName == null || circleName.isEmpty) ? 'This Circle' : circleName;
    presets.addAll([
      JourneyHistoryFilterPreset(
        id: 'circle-all-$circleId',
        label: '$name · All',
        state: 'all',
        circleId: circleId,
      ),
      JourneyHistoryFilterPreset(
        id: 'circle-completed-$circleId',
        label: '$name · Completed',
        state: 'completed',
        circleId: circleId,
      ),
    ]);
  }
  return presets;
}
