import 'package:coleggo/features/places/pulsing_meeting_pin.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('PulsingMeetingPin renders the meeting icon', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: PulsingMeetingPin(pulsing: false),
        ),
      ),
    );
    expect(find.byIcon(Icons.hail), findsOneWidget);
  });

  testWidgets('PulsingMeetingPin animates while pulsing is enabled',
      (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: PulsingMeetingPin(pulsing: true),
        ),
      ),
    );
    expect(find.byType(AnimatedBuilder), findsWidgets);
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.byIcon(Icons.hail), findsOneWidget);
  });
}
