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
  final rides = <SeatBoardRide>[];
  for (final circle in circles) {
    if (circle.worksiteId != worksiteId) continue;
    if (circle.state == CommuteCircleState.paused ||
        circle.state == CommuteCircleState.archived) {
      continue;
    }
    if (!circle.days.contains(weekday)) continue;
    JourneyOccurrence? journey;
    for (final item in journeys) {
      if (item.circleId != circle.id) continue;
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
      continue;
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
            return row == null ||
                row.status != JourneyAttendanceStatus.confirmed;
          }).length;
    rides.add(
      SeatBoardRide(
        circleId: circle.id,
        circleName: circle.name,
        journeyId: journey?.id,
        departureWindow:
            '${_hhmm(circle.departureWindowStartMinutes)}-${_hhmm(circle.departureWindowEndMinutes)}',
        meetingPointLabel: circle.meetingPointArea,
        seats: circle.availableSeats,
        travellingCount: travellingCount,
        seatsLeft: circle.availableSeats + freedToday,
        viewerIsMember: circle.members.any(
          (member) => member.profileId == viewerProfileId,
        ),
      ),
    );
  }
  rides.sort((a, b) => a.departureWindow.compareTo(b.departureWindow));
  return rides;
}

String _hhmm(int minutes) {
  final hour = (minutes ~/ 60).toString().padLeft(2, '0');
  final minute = (minutes % 60).toString().padLeft(2, '0');
  return '$hour:$minute';
}
