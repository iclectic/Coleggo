import 'package:coleggo/data/services/journey_history_filter_prefs.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('JourneyHistoryFilterPrefs', () {
    test('defaults to all journeys with no Circle', () async {
      SharedPreferences.setMockInitialValues({});
      final prefs = JourneyHistoryFilterPrefs(
        await SharedPreferences.getInstance(),
      );
      expect(prefs.loadStateFilter(), 'all');
      expect(prefs.loadCircleId(), isNull);
    });

    test('persists combined state and Circle filters', () async {
      SharedPreferences.setMockInitialValues({});
      final prefs = JourneyHistoryFilterPrefs(
        await SharedPreferences.getInstance(),
      );
      await prefs.save(state: 'completed', circleId: 'circle-1');
      expect(prefs.loadStateFilter(), 'completed');
      expect(prefs.loadCircleId(), 'circle-1');

      await prefs.save(state: 'archived', circleId: null);
      expect(prefs.loadStateFilter(), 'archived');
      expect(prefs.loadCircleId(), isNull);
    });
  });

  group('buildJourneyHistoryFilterPresets', () {
    test('includes active Circle combined presets', () {
      final presets = buildJourneyHistoryFilterPresets(
        activeCircleId: 'c1',
        activeCircleName: 'Solihull Corridor',
      );
      expect(presets.map((preset) => preset.id), contains('all'));
      expect(presets.map((preset) => preset.id), contains('completed'));
      expect(presets.map((preset) => preset.id), contains('archived'));
      expect(
        presets.map((preset) => preset.label),
        contains('Solihull Corridor · Completed'),
      );
      final circleCompleted = presets.firstWhere(
        (preset) => preset.id == 'circle-completed-c1',
      );
      expect(
        circleCompleted.matches(state: 'completed', circleId: 'c1'),
        isTrue,
      );
      expect(
        circleCompleted.matches(state: 'completed', circleId: null),
        isFalse,
      );
    });
  });
}
