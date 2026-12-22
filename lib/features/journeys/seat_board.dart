import '../../data/models/commute_circle.dart';
import '../../data/models/journey.dart';
import '../../data/models/seat_board_ride.dart';

/// Builds today's seat board from local Circles and journeys.
///
/// Local demo Circles store [CommuteCircle.availableSeats] as places still open.
List<SeatBoardRide> buildLocalSeatBoard({
  required List<CommuteCircle> circles,
  required List<JourneyOccurrence> journeys,
  required String worksiteId,
  required String viewerProfileId,
  DateTime? now,
}) {
  final today = now ?? DateTime.now();
  final weekday = today.weekday;
  final previousWeekday = weekday == 1 ? 7 : weekday - 1;
  final rides = <SeatBoardRide>[];
  for (final circle in circles) {
    if (circle.worksiteId != worksiteId) continue;
    if (circle.state == CommuteCircleState.paused ||
        circle.state == CommuteCircleState.archived) {
      continue;
    }
    if (circle.days.contains(weekday)) {
      final ride = _rideFor(
        circle: circle,
        journeys: journeys,
        today: today,
        viewerProfileId: viewerProfileId,
        direction: 'outbound',
        startMinutes: circle.departureWindowStartMinutes,
        endMinutes: circle.departureWindowEndMinutes,
      );
      if (ride != null) rides.add(ride);
    }
    final returnStart = circle.returnDepartureWindowStartMinutes;
    final returnEnd = circle.returnDepartureWindowEndMinutes;
    if (returnStart == null || returnEnd == null) continue;
    final returnNextDay = returnStart < circle.departureWindowStartMinutes;
    final returnDueToday = returnNextDay
        ? circle.days.contains(previousWeekday)
        : circle.days.contains(weekday);
    if (!returnDueToday) continue;
    final ride = _rideFor(
      circle: circle,
      journeys: journeys,
      today: today,
      viewerProfileId: viewerProfileId,
      direction: 'returning',
      startMinutes: returnStart,
      endMinutes: returnEnd,
    );
    if (ride != null) rides.add(ride);
  }
  rides.sort((a, b) => a.departureWindow.compareTo(b.departureWindow));
  return rides;
}

SeatBoardRide? _rideFor({
  required CommuteCircle circle,
  required List<JourneyOccurrence> journeys,
  required DateTime today,
  required String viewerProfileId,
  required String direction,
  required int startMinutes,
  required int endMinutes,
}) {
  JourneyOccurrence? journey;
  for (final item in journeys) {
    if (item.circleId != circle.id) continue;
    if (item.direction != direction) continue;
    if (item.date.year != today.year ||
        item.date.month != today.month ||
        item.date.day != today.day) {
      continue;
    }
    journey = item;
    break;
  }
  if (journey != null &&
      (journey.status == JourneyStatus.cancelled ||
          journey.status == JourneyStatus.completed ||
          journey.status == JourneyStatus.missed ||
          journey.status == JourneyStatus.archived)) {
    return null;
  }
  final passengerIds = circle.members
      .where(
        (member) =>
            member.role == CircleMemberRole.passenger &&
            member.status == CircleParticipationStatus.active,
      )
      .map((member) => member.profileId)
      .toSet();
  final travellingCount = journey == null
      ? passengerIds.length
      : journey.attendance
            .where(
              (row) =>
                  passengerIds.contains(row.profileId) &&
                  row.status == JourneyAttendanceStatus.confirmed,
            )
            .length;
  final freedToday = journey == null
      ? 0
      : passengerIds.where((profileId) {
          final row = journey!.attendance
              .where((item) => item.profileId == profileId)
              .firstOrNull;
          return row == null || row.status != JourneyAttendanceStatus.confirmed;
        }).length;
  return SeatBoardRide(
    circleId: circle.id,
    circleName: circle.name,
    journeyId: journey?.id,
    departureWindow: '${_hhmm(startMinutes)}-${_hhmm(endMinutes)}',
    meetingPointLabel: circle.meetingPointArea,
    seats: circle.availableSeats,
    travellingCount: travellingCount,
    seatsLeft: circle.availableSeats + freedToday,
    viewerIsMember: circle.members.any(
      (member) => member.profileId == viewerProfileId,
    ),
    direction: direction,
  );
}

String _hhmm(int minutes) {
  final hour = (minutes ~/ 60).toString().padLeft(2, '0');
  final minute = (minutes % 60).toString().padLeft(2, '0');
  return '$hour:$minute';
}
