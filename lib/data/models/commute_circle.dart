import 'reliability_profile.dart';
import 'shift_pattern.dart';

enum CommuteCircleState { forming, active, full, paused, archived }

enum CircleMemberRole { primaryDriver, backupDriver, passenger }

enum CircleParticipationStatus { active, paused }

class CirclePickupStop {
  const CirclePickupStop({
    required this.id,
    required this.sequence,
    required this.label,
    this.meetingPlaceId,
  });

  final String id;
  final int sequence;
  final String label;
  final String? meetingPlaceId;

  Map<String, dynamic> toJson() => {
    'id': id,
    'sequence': sequence,
    'label': label,
    'meetingPlaceId': meetingPlaceId,
  };

  factory CirclePickupStop.fromJson(Map<String, dynamic> json) =>
      CirclePickupStop(
        id: json['id'] as String? ?? '',
        sequence: json['sequence'] as int? ?? 0,
        label: json['label'] as String? ?? '',
        meetingPlaceId: json['meetingPlaceId'] as String?,
      );
}

class CircleMember {
  const CircleMember({
    required this.profileId,
    required this.role,
    this.status = CircleParticipationStatus.active,
    this.pickupStopId,
  });

  final String profileId;
  final CircleMemberRole role;
  final CircleParticipationStatus status;
  final String? pickupStopId;

  bool get isDriver =>
      role == CircleMemberRole.primaryDriver ||
      role == CircleMemberRole.backupDriver;

  CircleMember copyWith({
    CircleParticipationStatus? status,
    String? pickupStopId,
    bool clearPickupStop = false,
  }) => CircleMember(
    profileId: profileId,
    role: role,
    status: status ?? this.status,
    pickupStopId: clearPickupStop ? null : (pickupStopId ?? this.pickupStopId),
  );

  Map<String, dynamic> toJson() => {
    'profileId': profileId,
    'role': role.name,
    'status': status.name,
    'pickupStopId': pickupStopId,
  };

  factory CircleMember.fromJson(Map<String, dynamic> json) => CircleMember(
    profileId: json['profileId'] as String,
    role: CircleMemberRole.values.byName(json['role'] as String),
    status: json['paused'] == true
        ? CircleParticipationStatus.paused
        : CircleParticipationStatus.values.byName(
            json['status'] as String? ?? CircleParticipationStatus.active.name,
          ),
    pickupStopId: json['pickupStopId'] as String?,
  );
}

class CircleActivity {
  const CircleActivity({
    required this.id,
    required this.label,
    required this.createdAt,
  });

  final String id;
  final String label;
  final DateTime createdAt;

  Map<String, dynamic> toJson() => {
    'id': id,
    'label': label,
    'createdAt': createdAt.toIso8601String(),
  };

  factory CircleActivity.fromJson(Map<String, dynamic> json) => CircleActivity(
    id: json['id'] as String,
    label: json['label'] as String,
    createdAt: DateTime.parse(json['createdAt'] as String),
  );
}

class CommuteCircle {
  const CommuteCircle({
    required this.id,
    required this.name,
    required this.workplaceId,
    required this.worksiteId,
    required this.state,
    required this.members,
    required this.days,
    required this.departureWindowStartMinutes,
    required this.departureWindowEndMinutes,
    this.returnDepartureWindowStartMinutes,
    this.returnDepartureWindowEndMinutes,
    required this.arrivalTargetMinutes,
    required this.meetingPointArea,
    this.meetingPlaceId,
    this.meetingPlaceApproxLatitude,
    this.meetingPlaceApproxLongitude,
    this.pickupRecognitionNote,
    required this.availableSeats,
    required this.rules,
    required this.shiftPattern,
    this.activity = const [],
    this.reliabilitySummaries = const [],
    this.costShareAgreement,
    this.costShareAmountPence,
    this.corridorBand,
    this.pickupStops = const [],
  });

  final String id;
  final String name;
  final String workplaceId;
  final String worksiteId;
  final CommuteCircleState state;
  final List<CircleMember> members;
  final Set<int> days;
  final int departureWindowStartMinutes;
  final int departureWindowEndMinutes;
  final int? returnDepartureWindowStartMinutes;
  final int? returnDepartureWindowEndMinutes;
  final int arrivalTargetMinutes;

  bool get hasReturnRide =>
      returnDepartureWindowStartMinutes != null &&
      returnDepartureWindowEndMinutes != null;
  final String meetingPointArea;
  final String? meetingPlaceId;
  final double? meetingPlaceApproxLatitude;
  final double? meetingPlaceApproxLongitude;
  final String? pickupRecognitionNote;
  final int availableSeats;
  final List<String> rules;
  final ShiftPattern shiftPattern;
  final List<CircleActivity> activity;
  final List<CommuteReliabilityProfile> reliabilitySummaries;
  final String? costShareAgreement;
  final int? costShareAmountPence;
  final String? corridorBand;
  final List<CirclePickupStop> pickupStops;

  bool get hasMappedPublicLandmark =>
      meetingPlaceId != null &&
      meetingPlaceApproxLatitude != null &&
      meetingPlaceApproxLongitude != null;

  bool get hasBackupDriver =>
      members.any((member) => member.role == CircleMemberRole.backupDriver);

  CommuteCircle copyWith({
    CommuteCircleState? state,
    List<CircleMember>? members,
    int? availableSeats,
    List<CircleActivity>? activity,
    String? meetingPointArea,
    String? meetingPlaceId,
    double? meetingPlaceApproxLatitude,
    double? meetingPlaceApproxLongitude,
    String? pickupRecognitionNote,
    bool clearPickupRecognitionNote = false,
    Set<int>? days,
    int? departureWindowStartMinutes,
    int? departureWindowEndMinutes,
    int? returnDepartureWindowStartMinutes,
    int? returnDepartureWindowEndMinutes,
    bool clearReturnRide = false,
    String? costShareAgreement,
    int? costShareAmountPence,
    String? corridorBand,
    bool clearCostShare = false,
    bool clearMeetingPlaceBind = false,
    List<CirclePickupStop>? pickupStops,
  }) => CommuteCircle(
    id: id,
    name: name,
    workplaceId: workplaceId,
    worksiteId: worksiteId,
    state: state ?? this.state,
    members: members ?? this.members,
    days: days ?? this.days,
    departureWindowStartMinutes:
        departureWindowStartMinutes ?? this.departureWindowStartMinutes,
    departureWindowEndMinutes:
        departureWindowEndMinutes ?? this.departureWindowEndMinutes,
    returnDepartureWindowStartMinutes: clearReturnRide
        ? null
        : (returnDepartureWindowStartMinutes ??
              this.returnDepartureWindowStartMinutes),
    returnDepartureWindowEndMinutes: clearReturnRide
        ? null
        : (returnDepartureWindowEndMinutes ??
              this.returnDepartureWindowEndMinutes),
    arrivalTargetMinutes: arrivalTargetMinutes,
    meetingPointArea: meetingPointArea ?? this.meetingPointArea,
    meetingPlaceId: clearMeetingPlaceBind
        ? null
        : (meetingPlaceId ?? this.meetingPlaceId),
    meetingPlaceApproxLatitude: clearMeetingPlaceBind
        ? null
        : (meetingPlaceApproxLatitude ?? this.meetingPlaceApproxLatitude),
    meetingPlaceApproxLongitude: clearMeetingPlaceBind
        ? null
        : (meetingPlaceApproxLongitude ?? this.meetingPlaceApproxLongitude),
    pickupRecognitionNote: clearPickupRecognitionNote
        ? null
        : (pickupRecognitionNote ?? this.pickupRecognitionNote),
    availableSeats: availableSeats ?? this.availableSeats,
    rules: rules,
    shiftPattern: shiftPattern,
    activity: activity ?? this.activity,
    reliabilitySummaries: reliabilitySummaries,
    costShareAgreement: clearCostShare
        ? null
        : (costShareAgreement ?? this.costShareAgreement),
    costShareAmountPence: clearCostShare
        ? null
        : (costShareAmountPence ?? this.costShareAmountPence),
    corridorBand: clearCostShare ? null : (corridorBand ?? this.corridorBand),
    pickupStops: pickupStops ?? this.pickupStops,
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'workplaceId': workplaceId,
    'worksiteId': worksiteId,
    'state': state.name,
    'members': members.map((member) => member.toJson()).toList(),
    'days': days.toList(),
    'departureWindowStartMinutes': departureWindowStartMinutes,
    'departureWindowEndMinutes': departureWindowEndMinutes,
    'returnDepartureWindowStartMinutes': returnDepartureWindowStartMinutes,
    'returnDepartureWindowEndMinutes': returnDepartureWindowEndMinutes,
    'arrivalTargetMinutes': arrivalTargetMinutes,
    'meetingPointArea': meetingPointArea,
    'meetingPlaceId': meetingPlaceId,
    'meetingPlaceApproxLatitude': meetingPlaceApproxLatitude,
    'meetingPlaceApproxLongitude': meetingPlaceApproxLongitude,
    'pickupRecognitionNote': pickupRecognitionNote,
    'availableSeats': availableSeats,
    'rules': rules,
    'shiftPattern': shiftPattern.toJson(),
    'activity': activity.map((item) => item.toJson()).toList(),
    'reliabilitySummaries': reliabilitySummaries
        .map((item) => item.toJson())
        .toList(),
    'costShareAgreement': costShareAgreement,
    'costShareAmountPence': costShareAmountPence,
    'corridorBand': corridorBand,
    'pickupStops': pickupStops.map((stop) => stop.toJson()).toList(),
  };

  factory CommuteCircle.fromJson(Map<String, dynamic> json) => CommuteCircle(
    id: json['id'] as String,
    name: json['name'] as String,
    workplaceId: json['workplaceId'] as String,
    worksiteId: json['worksiteId'] as String,
    state: CommuteCircleState.values.byName(json['state'] as String),
    members: (json['members'] as List<dynamic>)
        .map((member) => CircleMember.fromJson(member as Map<String, dynamic>))
        .toList(),
    days: (json['days'] as List<dynamic>).cast<int>().toSet(),
    departureWindowStartMinutes: json['departureWindowStartMinutes'] as int,
    departureWindowEndMinutes: json['departureWindowEndMinutes'] as int,
    returnDepartureWindowStartMinutes:
        json['returnDepartureWindowStartMinutes'] as int?,
    returnDepartureWindowEndMinutes:
        json['returnDepartureWindowEndMinutes'] as int?,
    arrivalTargetMinutes: json['arrivalTargetMinutes'] as int,
    meetingPointArea:
        json['meetingPointArea'] as String? ??
        json['meetingPointLabel'] as String? ??
        'Public meeting point',
    meetingPlaceId: json['meetingPlaceId'] as String?,
    meetingPlaceApproxLatitude: (json['meetingPlaceApproxLatitude'] as num?)
        ?.toDouble(),
    meetingPlaceApproxLongitude: (json['meetingPlaceApproxLongitude'] as num?)
        ?.toDouble(),
    pickupRecognitionNote: json['pickupRecognitionNote'] as String?,
    availableSeats: json['availableSeats'] as int,
    rules: (json['rules'] as List<dynamic>).cast<String>(),
    shiftPattern: ShiftPattern.fromJson(
      json['shiftPattern'] as Map<String, dynamic>,
    ),
    activity: (json['activity'] as List<dynamic>? ?? const [])
        .map((item) => CircleActivity.fromJson(item as Map<String, dynamic>))
        .toList(),
    reliabilitySummaries:
        (json['reliabilitySummaries'] as List<dynamic>? ?? const [])
            .map(
              (item) => CommuteReliabilityProfile.fromJson(
                item as Map<String, dynamic>,
              ),
            )
            .toList(),
    costShareAgreement: json['costShareAgreement'] as String?,
    costShareAmountPence: json['costShareAmountPence'] as int?,
    corridorBand: json['corridorBand'] as String?,
    pickupStops: (json['pickupStops'] as List<dynamic>? ?? const [])
        .map((item) => CirclePickupStop.fromJson(item as Map<String, dynamic>))
        .toList(),
  );
}
