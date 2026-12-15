import 'package:coleggo/core/utils/share_trip_summary.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:share_plus/share_plus.dart';

void main() {
  testWidgets('shares completed trip summary through the platform sheet',
      (tester) async {
    ShareParams? captured;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) {
              return TextButton(
                onPressed: () => shareTripSummary(
                  context,
                  summaryCopy: 'Coleggo journey summary\nStatus: Commute marked complete',
                  completed: true,
                  share: (params) async {
                    captured = params;
                    return ShareResult.unavailable;
                  },
                ),
                child: const Text('Share'),
              );
            },
          ),
        ),
      ),
    );

    await tester.tap(find.text('Share'));
    await tester.pump();

    expect(captured?.text, contains('Commute marked complete'));
    expect(captured?.subject, 'Coleggo completed trip summary');
  });

  testWidgets('shows a snackbar when the trip summary is empty', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) {
              return TextButton(
                onPressed: () => shareTripSummary(
                  context,
                  summaryCopy: '   ',
                  share: (_) async => ShareResult.unavailable,
                ),
                child: const Text('Share'),
              );
            },
          ),
        ),
      ),
    );

    await tester.tap(find.text('Share'));
    await tester.pump();

    expect(find.text('Trip summary is not available to share yet.'), findsOneWidget);
  });
}
