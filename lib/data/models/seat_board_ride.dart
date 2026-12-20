class SeatBoardRide {
  const SeatBoardRide({
    required this.circleId,
    required this.circleName,
    required this.departureWindow,
    required this.seats,
    required this.travellingCount,
    required this.seatsLeft,
    required this.viewerIsMember,
    this.journeyId,
    this.meetingPointLabel,
    this.driverFirstName,
    this.direction = 'outbound',
  });

  final String circleId;
  final String circleName;
  final String? journeyId;
  final String departureWindow;
  final String? meetingPointLabel;
  final String? driverFirstName;
  final int seats;
  final int travellingCount;
  final int seatsLeft;
  final bool viewerIsMember;
  final String direction;

  bool get isReturnRide => direction == 'returning';

  factory SeatBoardRide.fromJson(Map<String, dynamic> json) {
    return SeatBoardRide(
      circleId: json['circleId'] as String? ?? '',
      circleName: json['circleName'] as String? ?? '',
      journeyId: json['journeyId'] as String?,
      departureWindow: json['departureWindow'] as String? ?? '',
      meetingPointLabel: json['meetingPointLabel'] as String?,
      driverFirstName: json['driverFirstName'] as String?,
      seats: _asInt(json['seats']),
      travellingCount: _asInt(json['travellingCount']),
      seatsLeft: _asInt(json['seatsLeft']),
      viewerIsMember: json['viewerIsMember'] == true,
      direction: json['direction'] as String? ?? 'outbound',
    );
  }
}

int _asInt(Object? value) {
  if (value is int) return value;
  if (value is num) return value.round();
  return 0;
}

int seatsLeftForRide({required int capacity, required int travellingCount}) {
  final left = capacity - travellingCount;
  return left < 0 ? 0 : left;
}
