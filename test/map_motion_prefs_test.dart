import 'package:coleggo/data/services/map_motion_prefs.dart';
import 'package:coleggo/features/places/map_motion.dart';
import 'package:coleggo/features/places/pulsing_meeting_pin.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('MapMotionPrefs defaults to false and persists', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = MapMotionPrefs(await SharedPreferences.getInstance());
    expect(prefs.load(), isFalse);
    await prefs.save(true);
    expect(prefs.load(), isTrue);
    await prefs.save(false);
    expect(prefs.load(), isFalse);
  });

  testWidgets('prefersReducedMapMotion honours user preference', (tester) async {
    late bool reduced;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) {
            reduced = prefersReducedMapMotion(
              context,
              userPrefersReduced: true,
            );
            return const SizedBox.shrink();
          },
        ),
      ),
    );
    expect(reduced, isTrue);
  });

  testWidgets('prefersReducedMapMotion honours MediaQuery.disableAnimations',
      (tester) async {
    late bool reduced;
    await tester.pumpWidget(
      MediaQuery(
        data: const MediaQueryData(disableAnimations: true),
        child: MaterialApp(
          home: Builder(
            builder: (context) {
              reduced = prefersReducedMapMotion(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      ),
    );
    expect(reduced, isTrue);
  });

  testWidgets('PulsingMeetingPin stays still when reduceMotion is true',
      (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: PulsingMeetingPin(pulsing: true, reduceMotion: true),
        ),
      ),
    );
    expect(find.byIcon(Icons.hail), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.byIcon(Icons.hail), findsOneWidget);
  });
}
