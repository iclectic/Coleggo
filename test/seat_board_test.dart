import 'package:coleggo/data/models/commute_circle.dart';
import 'package:coleggo/data/models/journey.dart';
import 'package:coleggo/data/models/seat_board_ride.dart';
import 'package:coleggo/data/models/shift_pattern.dart';

import 'package:coleggo/features/journeys/seat_board.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('seats left never drops below zero', () {
    expect(seatsLeftForRide(capacity: 3, travellingCount: 1), 2);
    expect(seatsLeftForRide(capacity: 2, travellingCount: 5), 0);
  });

  test('local seat board lists today\'s worksite rides and open seats', () {
    final today = DateTime(2026, 12, 21); // Monday
    final circle = CommuteCircle(
      id: 'circle-1',
      name: 'Airport City morning',
      workplaceId: 'wp',
      worksiteId: 'site-1',
      state: CommuteCircleState.active,
      members: const [
        CircleMember(profileId: 'driver', role: CircleMemberRole.primaryDriver),
        CircleMember(profileId: 'p1', role: CircleMemberRole.passenger),
      ],
      days: const {1},
      departureWindowStartMinutes: 7 * 60,
      departureWindowEndMinutes: 7 * 60 + 20,
      returnDepartureWindowStartMinutes: 17 * 60,
      returnDepartureWindowEndMinutes: 17 * 60 + 20,
      arrivalTargetMinutes: 8 * 60,
      meetingPointArea: 'Station forecourt',
      availableSeats: 2,
      rules: const [],
      shiftPattern: ShiftPattern.standardOffice,
    );
    final journey = JourneyOccurrence(
      id: 'journey-1',
      circleId: 'circle-1',
      date: today,
      departureWindowStartMinutes: 7 * 60,
      departureWindowEndMinutes: 7 * 60 + 20,
      arrivalTargetMinutes: 8 * 60,
      worksiteId: 'site-1',
      status: JourneyStatus.confirmed,
      memberIds: const ['driver', 'p1'],
      attendance: [
        JourneyAttendance(
          profileId: 'p1',
          status: JourneyAttendanceStatus.notTravelling,
          updatedAt: today,
        ),
      ],
      backupPlan: JourneyBackupPlan(
        primaryDriverId: 'driver',
        cancellationDeadline: today,
        alternativeMatchIds: const [],
        publicTransportNote: 'Public pickup only.',
      ),
    );

    final openRide = buildLocalSeatBoard(
      circles: [circle],
      journeys: const [],
      worksiteId: 'site-1',
      viewerProfileId: 'local-user',
      now: today,
    );
    expect(openRide, hasLength(2));
    expect(openRide.first.seatsLeft, 2);
    expect(openRide.first.meetingPointLabel, 'Station forecourt');
    expect(openRide.first.viewerIsMember, isFalse);
    expect(openRide.last.isReturnRide, isTrue);
    expect(openRide.last.departureWindow, '17:00-17:20');

    final freedRide = buildLocalSeatBoard(
      circles: [circle],
      journeys: [journey],
      worksiteId: 'site-1',
      viewerProfileId: 'local-user',
      now: today,
    );
    expect(freedRide, hasLength(2));
    expect(freedRide.first.seatsLeft, 3);
    expect(freedRide.first.travellingCount, 0);
  });

  test('local seat board hides a cancelled ride for today', () {
    final today = DateTime(2026, 12, 21);
    final circle = CommuteCircle(
      id: 'circle-1',
      name: 'Airport City morning',
      workplaceId: 'wp',
      worksiteId: 'site-1',
      state: CommuteCircleState.active,
      members: const [
        CircleMember(profileId: 'driver', role: CircleMemberRole.primaryDriver),
      ],
      days: const {1},
      departureWindowStartMinutes: 7 * 60,
      departureWindowEndMinutes: 7 * 60 + 20,
      arrivalTargetMinutes: 8 * 60,
      meetingPointArea: 'Station forecourt',
      availableSeats: 2,
      rules: const [],
      shiftPattern: ShiftPattern.standardOffice,
    );
    final journey = JourneyOccurrence(
      id: 'journey-1',
      circleId: 'circle-1',
      date: today,
      departureWindowStartMinutes: 7 * 60,
      departureWindowEndMinutes: 7 * 60 + 20,
      arrivalTargetMinutes: 8 * 60,
      worksiteId: 'site-1',
      status: JourneyStatus.cancelled,
      memberIds: const ['driver'],
      attendance: const [],
      backupPlan: JourneyBackupPlan(
        primaryDriverId: 'driver',
        cancellationDeadline: today,
        alternativeMatchIds: const [],
        publicTransportNote: 'Public pickup only.',
      ),
    );

    final rides = buildLocalSeatBoard(
      circles: [circle],
      journeys: [journey],
      worksiteId: 'site-1',
      viewerProfileId: 'local-user',
      now: today,
    );
    expect(rides, isEmpty);
  });
}
