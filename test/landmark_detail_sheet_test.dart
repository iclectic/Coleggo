import 'package:coleggo/data/models/meeting_place.dart';
import 'package:coleggo/features/places/landmark_detail_sheet.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const place = MeetingPlaceSuggestion(
    id: 'de-ber-hbf',
    label: 'Berlin Hauptbahnhof Europaplatz entrance',
    locality: 'Berlin',
    approxLatitude: 52.5251,
    approxLongitude: 13.3694,
    region: 'DE',
    cityId: 'de-berlin',
  );

  testWidgets('LandmarkDetailSheet shows public landmark details',
      (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: LandmarkDetailSheet(place: place),
        ),
      ),
    );

    expect(find.text('Berlin Hauptbahnhof Europaplatz entrance'), findsOneWidget);
    expect(find.textContaining('Berlin · public landmark'), findsOneWidget);
    expect(find.text('Open in Maps'), findsOneWidget);
    expect(find.text('Copy approximate coordinates'), findsOneWidget);
    expect(find.textContaining('Exact home addresses are never shown'), findsOneWidget);
    expect(find.textContaining('Use as Circle meeting point'), findsNothing);
  });

  testWidgets('LandmarkDetailSheet can bind a Circle meeting point',
      (tester) async {
    LandmarkBindTarget? bound;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: LandmarkDetailSheet(
            place: place,
            bindTargets: const [
              LandmarkBindTarget(
                circleId: 'circle-1',
                circleName: 'Berlin North',
              ),
            ],
            onBindMeetingPoint: (target) async {
              bound = target;
            },
          ),
        ),
      ),
    );

    expect(find.textContaining('Use as Circle meeting point'), findsOneWidget);
    expect(find.text('Set for Berlin North'), findsOneWidget);
    await tester.tap(find.text('Set for Berlin North'));
    await tester.pumpAndSettle();
    expect(bound?.circleId, 'circle-1');
  });
}
