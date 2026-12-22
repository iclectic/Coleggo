import 'cancellation_record.dart';

enum JourneyStatus {
  scheduled,
  awaitingConfirmation,
  confirmed,
  completed,
  cancelled,
  missed,
  archived,
}

enum JourneyAttendanceStatus { confirmed, notTravelling, undecided }

class JourneyAttendance {
  const JourneyAttendance({
    required this.profileId,
    required this.status,
    required this.updatedAt,
  });

  final String profileId;
  final JourneyAttendanceStatus status;
  final DateTime updatedAt;

  Map<String, dynamic> toJson() => {
    'profileId': profileId,
    'status': status.name,
    'updatedAt': updatedAt.toIso8601String(),
  };

  factory JourneyAttendance.fromJson(Map<String, dynamic> json) =>
      JourneyAttendance(
        profileId: json['profileId'] as String,
        status: JourneyAttendanceStatus.values.byName(json['status'] as String),
        updatedAt: DateTime.parse(json['updatedAt'] as String),
      );
}

class JourneyBackupPlan {
  const JourneyBackupPlan({
    required this.primaryDriverId,
    this.backupDriverId,
    this.cancellationDeadline,
    this.alternativeMatchIds = const [],
    this.publicTransportNote,
  });

  final String primaryDriverId;
  final String? backupDriverId;
  final DateTime? cancellationDeadline;
  final List<String> alternativeMatchIds;
  final String? publicTransportNote;

  JourneyBackupPlan copyWith({String? backupDriverId}) => JourneyBackupPlan(
    primaryDriverId: primaryDriverId,
    backupDriverId: backupDriverId ?? this.backupDriverId,
    cancellationDeadline: cancellationDeadline,
    alternativeMatchIds: alternativeMatchIds,
    publicTransportNote: publicTransportNote,
  );

  Map<String, dynamic> toJson() => {
    'primaryDriverId': primaryDriverId,
    'backupDriverId': backupDriverId,
    'cancellationDeadline': cancellationDeadline?.toIso8601String(),
    'alternativeMatchIds': alternativeMatchIds,
    'publicTransportNote': publicTransportNote,
  };

  factory JourneyBackupPlan.fromJson(Map<String, dynamic> json) =>
      JourneyBackupPlan(
        primaryDriverId: json['primaryDriverId'] as String,
        backupDriverId: json['backupDriverId'] as String?,
        cancellationDeadline: json['cancellationDeadline'] == null
            ? null
            : DateTime.parse(json['cancellationDeadline'] as String),
        alternativeMatchIds:
            (json['alternativeMatchIds'] as List<dynamic>? ?? const [])
                .cast<String>(),
        publicTransportNote: json['publicTransportNote'] as String?,
      );
}

class TripProgressStep {
  const TripProgressStep({
    required this.id,
    required this.label,
    required this.done,
    required this.current,
  });

  final String id;
  final String label;
  final bool done;
  final bool current;

  factory TripProgressStep.fromJson(Map<String, dynamic> json) =>
      TripProgressStep(
        id: json['id'] as String? ?? 'planned',
        label: json['label'] as String? ?? 'Planned commute',
        done: json['done'] == true,
        current: json['current'] == true,
      );
}

class WalkingToPickupMember {
  const WalkingToPickupMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory WalkingToPickupMember.fromJson(Map<String, dynamic> json) =>
      WalkingToPickupMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class BoardedMember {
  const BoardedMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory BoardedMember.fromJson(Map<String, dynamic> json) =>
      BoardedMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class PassengerArrivedAtWorksiteMember {
  const PassengerArrivedAtWorksiteMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory PassengerArrivedAtWorksiteMember.fromJson(
          Map<String, dynamic> json) =>
      PassengerArrivedAtWorksiteMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class ThanksMember {
  const ThanksMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory ThanksMember.fromJson(Map<String, dynamic> json) => ThanksMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class WaitingAtPickupMember {
  const WaitingAtPickupMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory WaitingAtPickupMember.fromJson(Map<String, dynamic> json) =>
      WaitingAtPickupMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class SpottedVehicleMember {
  const SpottedVehicleMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory SpottedVehicleMember.fromJson(Map<String, dynamic> json) =>
      SpottedVehicleMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class MeetingPointAcknowledgedMember {
  const MeetingPointAcknowledgedMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory MeetingPointAcknowledgedMember.fromJson(Map<String, dynamic> json) =>
      MeetingPointAcknowledgedMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class SkippedTodayMember {
  const SkippedTodayMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory SkippedTodayMember.fromJson(Map<String, dynamic> json) =>
      SkippedTodayMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class ExpectedAtPickupMember {
  const ExpectedAtPickupMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory ExpectedAtPickupMember.fromJson(Map<String, dynamic> json) =>
      ExpectedAtPickupMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class TravellingToWorksiteMember {
  const TravellingToWorksiteMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory TravellingToWorksiteMember.fromJson(Map<String, dynamic> json) =>
      TravellingToWorksiteMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class FeedbackPendingMember {
  const FeedbackPendingMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory FeedbackPendingMember.fromJson(Map<String, dynamic> json) =>
      FeedbackPendingMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class ThanksPendingMember {
  const ThanksPendingMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory ThanksPendingMember.fromJson(Map<String, dynamic> json) =>
      ThanksPendingMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class ConfirmedTravellingMember {
  const ConfirmedTravellingMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory ConfirmedTravellingMember.fromJson(Map<String, dynamic> json) =>
      ConfirmedTravellingMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class AwaitingConfirmationMember {
  const AwaitingConfirmationMember({
    required this.profileId,
    required this.firstName,
  });

  final String profileId;
  final String firstName;

  factory AwaitingConfirmationMember.fromJson(Map<String, dynamic> json) =>
      AwaitingConfirmationMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
      );
}

class PassengerDelayedMember {
  const PassengerDelayedMember({
    required this.profileId,
    required this.firstName,
    required this.delayMinutes,
  });

  final String profileId;
  final String firstName;
  final int delayMinutes;

  factory PassengerDelayedMember.fromJson(Map<String, dynamic> json) =>
      PassengerDelayedMember(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
        delayMinutes: json['delayMinutes'] as int? ?? 0,
      );
}

class CommuteFeedbackTarget {
  const CommuteFeedbackTarget({
    required this.profileId,
    required this.firstName,
    this.alreadySubmitted = false,
    this.submittedAt,
    this.submittedAgeLabel,
    this.submittedMayBeStale = false,
    this.suggestRefreshStale = false,
    this.canClear = false,
    this.canChangeTags = false,
    this.tags = const [],
    this.tagLabels = const [],
  });

  final String profileId;
  final String firstName;
  final bool alreadySubmitted;
  final DateTime? submittedAt;
  final String? submittedAgeLabel;
  final bool submittedMayBeStale;
  final bool suggestRefreshStale;
  final bool canClear;
  final bool canChangeTags;
  final List<String> tags;
  final List<String> tagLabels;

  factory CommuteFeedbackTarget.fromJson(Map<String, dynamic> json) =>
      CommuteFeedbackTarget(
        profileId: json['profileId'] as String? ?? '',
        firstName: json['firstName'] as String? ?? 'Colleague',
        alreadySubmitted: json['alreadySubmitted'] == true,
        submittedAt: json['submittedAt'] == null
            ? null
            : DateTime.tryParse(json['submittedAt'] as String),
        submittedAgeLabel: json['submittedAgeLabel'] as String?,
        submittedMayBeStale: json['submittedMayBeStale'] == true,
        suggestRefreshStale: json['suggestRefreshStale'] == true,
        canClear: json['canClear'] == true,
        canChangeTags: json['canChangeTags'] == true,
        tags: (json['tags'] as List<dynamic>? ?? const [])
            .map((item) => item.toString())
            .where((item) => item.isNotEmpty)
            .toList(),
        tagLabels: (json['tagLabels'] as List<dynamic>? ?? const [])
            .map((item) => item.toString())
            .where((item) => item.trim().isNotEmpty)
            .toList(),
      );
}

class CommuteFeedbackTagOption {
  const CommuteFeedbackTagOption({
    required this.id,
    required this.label,
    this.warning = false,
  });

  final String id;
  final String label;
  final bool warning;

  factory CommuteFeedbackTagOption.fromJson(Map<String, dynamic> json) =>
      CommuteFeedbackTagOption(
        id: json['id'] as String? ?? '',
        label: json['label'] as String? ?? '',
        warning: json['warning'] == true,
      );
}

class JourneyTripCard {
  const JourneyTripCard({
    this.meetingPointLabel,
    this.pickupRecognitionNote,
    this.meetingPlaceId,
    this.meetingPlaceApproxLatitude,
    this.meetingPlaceApproxLongitude,
    this.meetingPointAcknowledgedCount = 0,
    this.meetingPointAcknowledgedByMe = false,
    this.canClearMeetingPointAcknowledged = false,
    this.meetingPointAcknowledgedMembers = const [],
    this.meetingPointAcknowledgedLabel,
    this.waitingAtPickupCount = 0,
    this.waitingAtPickupByMe = false,
    this.canMarkWaitingAtPickup = false,
    this.suggestMarkWaitingAtPickup = false,
    this.suggestMarkWaitingAtPickupLabel,
    this.canClearWaitingAtPickup = false,
    this.waitingAtPickupMembers = const [],
    this.waitingAtPickupLabel,
    this.spottedVehicleCount = 0,
    this.spottedVehicleByMe = false,
    this.canMarkSpottedVehicle = false,
    this.canClearSpottedVehicle = false,
    this.spottedVehicleMembers = const [],
    this.spottedVehicleLabel,
    this.walkingToPickupCount = 0,
    this.walkingToPickupByMe = false,
    this.canMarkWalkingToPickup = false,
    this.canClearWalkingToPickup = false,
    this.walkingToPickupMembers = const [],
    this.walkingToPickupLabel,
    this.boardedCount = 0,
    this.boardedByMe = false,
    this.canMarkBoarded = false,
    this.suggestMarkBoarded = false,
    this.suggestMarkBoardedLabel,
    this.canClearBoarded = false,
    this.boardedMembers = const [],
    this.boardedLabel,
    this.passengerArrivedAtWorksiteCount = 0,
    this.passengerArrivedAtWorksiteByMe = false,
    this.canMarkPassengerArrivedAtWorksite = false,
    this.canClearPassengerArrivedAtWorksite = false,
    this.passengerArrivedAtWorksiteMembers = const [],
    this.passengerArrivedAtWorksiteLabel,
    this.allBoardedArrivedAtWorksite = false,
    this.allBoardedArrivedAtWorksiteLabel,
    this.seatCapacity,
    this.confirmedCount = 0,
    this.confirmedByMe = false,
    this.confirmedMembers = const [],
    this.confirmedLabel,
    this.awaitingConfirmationCount = 0,
    this.awaitingConfirmationByMe = false,
    this.awaitingConfirmationMembers = const [],
    this.awaitingConfirmationLabel,
    this.seatFillLabel,
    this.driverDepartedForPickupAt,
    this.driverArrivedAtPickupAt,
    this.driverUnderwayToWorksiteAt,
    this.driverArrivedAtWorksiteAt,
    this.driverEnRouteToPickup = false,
    this.driverArrivedAtPickup = false,
    this.driverLookingAtPickupAt,
    this.driverLookingAtPickup = false,
    this.driverLastCallAt,
    this.driverLastCall = false,
    this.driverReadyToBoardAt,
    this.driverReadyToBoard = false,
    this.driverUnderwayToWorksite = false,
    this.driverArrivedAtWorksite = false,
    this.canMarkDriverEnRoute = false,
    this.canClearDriverEnRoute = false,
    this.canMarkDriverArrived = false,
    this.canClearDriverArrived = false,
    this.canMarkDriverLooking = false,
    this.canClearDriverLooking = false,
    this.canMarkDriverLastCall = false,
    this.canClearDriverLastCall = false,
    this.canMarkDriverReadyToBoard = false,
    this.canClearDriverReadyToBoard = false,
    this.canMarkJourneyUnderway = false,
    this.canClearJourneyUnderway = false,
    this.allTravellingBoarded = false,
    this.allTravellingBoardedLabel,
    this.suggestMarkJourneyUnderway = false,
    this.suggestMarkJourneyUnderwayLabel,
    this.canMarkArrivedAtWorksite = false,
    this.canClearArrivedAtWorksite = false,
    this.suggestMarkArrivedAtWorksite = false,
    this.suggestMarkArrivedAtWorksiteLabel,
    this.suggestLeaveFeedback = false,
    this.suggestLeaveFeedbackLabel,
    this.journeyCompleted = false,
    this.journeyCompletedAt,
    this.driverEnRouteAgeLabel,
    this.driverEnRouteMayBeStale = false,
    this.driverArrivedAtPickupAgeLabel,
    this.driverArrivedAtPickupMayBeStale = false,
    this.driverLookingAgeLabel,
    this.driverLookingMayBeStale = false,
    this.driverLastCallAgeLabel,
    this.driverLastCallMayBeStale = false,
    this.driverReadyToBoardAgeLabel,
    this.driverReadyToBoardMayBeStale = false,
    this.walkingToPickupAgeLabel,
    this.walkingToPickupMayBeStale = false,
    this.waitingAtPickupAgeLabel,
    this.waitingAtPickupMayBeStale = false,
    this.spottedVehicleAgeLabel,
    this.spottedVehicleMayBeStale = false,
    this.boardedAgeLabel,
    this.boardedMayBeStale = false,
    this.passengerArrivedAtWorksiteAgeLabel,
    this.passengerArrivedAtWorksiteMayBeStale = false,
    this.passengerDelayedAgeLabel,
    this.passengerDelayedMayBeStale = false,
    this.driverDelayedAgeLabel,
    this.driverDelayedMayBeStale = false,
    this.meetingPointAcknowledgedAgeLabel,
    this.meetingPointAcknowledgedMayBeStale = false,
    this.skippedTodayAgeLabel,
    this.skippedTodayMayBeStale = false,
    this.thankedDriverAgeLabel,
    this.thankedDriverMayBeStale = false,
    this.feedbackSubmittedAgeLabel,
    this.feedbackSubmittedMayBeStale = false,
    this.driverUnderwayAgeLabel,
    this.driverUnderwayMayBeStale = false,
    this.driverArrivedAtWorksiteAgeLabel,
    this.driverArrivedAtWorksiteMayBeStale = false,
    this.journeyCompletedAgeLabel,
    this.canMarkJourneyComplete = false,
    this.canClearJourneyComplete = false,
    this.journeyCompleteExpiresAt,
    this.journeyCompleteWorkingDayNote,
    this.suggestMarkJourneyComplete = false,
    this.suggestMarkJourneyCompleteLabel,
    this.suggestCopyTripSummary = false,
    this.suggestCopyTripSummaryLabel,
    this.thanksCount = 0,
    this.thankedByMe = false,
    this.canThankDriver = false,
    this.canClearThanks = false,
    this.thanksExpiresAt,
    this.thanksWorkingDayNote,
    this.thanksMembers = const [],
    this.thanksLabel,
    this.allEligibleThanked = false,
    this.allEligibleThankedLabel,
    this.thanksPendingCount = 0,
    this.thanksPendingMembers = const [],
    this.thanksPendingLabel,
    this.suggestThankDriver = false,
    this.suggestThankDriverLabel,
    this.suggestCostShareAfterThanks = false,
    this.suggestCostShareAfterThanksLabel,
    this.costShareAgreement,
    this.costShareAmountPence,
    this.costShareDisclaimer,
    this.driverDelayedAt,
    this.driverDelayMinutes,
    this.driverDelayed = false,
    this.canMarkDriverDelayed = false,
    this.canClearDriverDelayed = false,
    this.driverDelayLeg,
    this.driverDelayLabel,
    this.passengerDelayedCount = 0,
    this.passengerDelayedByMe = false,
    this.passengerDelayMinutes,
    this.passengerDelayLabel,
    this.passengerDelaySummaryLabel,
    this.passengerDelayedMembers = const [],
    this.canMarkPassengerDelayed = false,
    this.canClearPassengerDelayed = false,
    this.delayWorkingDayNote,
    this.skippedTodayCount = 0,
    this.skippedTodayByMe = false,
    this.canSkipToday = false,
    this.canClearSkipToday = false,
    this.skipWorkingDayNote,
    this.skippedTodayMembers = const [],
    this.skippedTodayLabel,
    this.expectedAtPickupCount = 0,
    this.expectedAtPickupByMe = false,
    this.expectedAtPickupMembers = const [],
    this.expectedAtPickupLabel,
    this.travellingToWorksiteCount = 0,
    this.travellingToWorksiteByMe = false,
    this.travellingToWorksiteMembers = const [],
    this.travellingToWorksiteLabel,
    this.feedbackTargets = const [],
    this.canLeaveFeedback = false,
    this.canClearFeedback = false,
    this.canChangeFeedback = false,
    this.feedbackTagOptions = const [],
    this.feedbackPendingCount = 0,
    this.feedbackPendingMembers = const [],
    this.feedbackPendingLabel,
    this.feedbackExpiresAt,
    this.feedbackWorkingDayNote,
    this.progressPhase,
    this.progressLabel,
    this.lastRefreshedLabel,
    this.progressStaleHint,
    this.suggestRefreshStaleSignal = false,
    this.suggestRefreshStaleSignalLabel,
    this.suggestRefreshStaleReadiness = false,
    this.suggestRefreshStaleReadinessLabel,
    this.suggestRefreshStaleWalkingToPickup = false,
    this.suggestRefreshStaleWaitingAtPickup = false,
    this.suggestRefreshStaleSpottedVehicle = false,
    this.suggestRefreshStaleBoarded = false,
    this.suggestRefreshStaleDriverDelayed = false,
    this.suggestRefreshStalePassengerDelayed = false,
    this.suggestRefreshStaleDelayLabel,
    this.suggestRefreshStaleSkipToday = false,
    this.suggestRefreshStaleSkipTodayLabel,
    this.suggestRefreshStaleMeetingPointAck = false,
    this.suggestRefreshStaleMeetingPointAckLabel,
    this.suggestRefreshStaleThanks = false,
    this.suggestRefreshStaleThanksLabel,
    this.suggestRefreshStaleFeedback = false,
    this.suggestRefreshStaleFeedbackLabel,
    this.progressSteps = const [],
    this.departureWindow,
    this.plannedPickupLabel,
    this.plannedDestinationLabel,
    this.vehicleSummary,
    this.vehicleColour,
    this.vehicleRegistration,
    this.vehicleDisplay,
    this.driverFirstName,
    this.worksiteName,
    this.workplaceName,
    this.worksiteApproxLatitude,
    this.worksiteApproxLongitude,
    this.timingNote,
    this.summaryCopy,
  });

  final String? meetingPointLabel;
  final String? pickupRecognitionNote;
  final String? meetingPlaceId;
  final double? meetingPlaceApproxLatitude;
  final double? meetingPlaceApproxLongitude;
  final int meetingPointAcknowledgedCount;
  final bool meetingPointAcknowledgedByMe;
  final bool canClearMeetingPointAcknowledged;
  final List<MeetingPointAcknowledgedMember> meetingPointAcknowledgedMembers;
  final String? meetingPointAcknowledgedLabel;
  final int waitingAtPickupCount;
  final bool waitingAtPickupByMe;
  final bool canMarkWaitingAtPickup;
  final bool suggestMarkWaitingAtPickup;
  final String? suggestMarkWaitingAtPickupLabel;
  final bool canClearWaitingAtPickup;
  final List<WaitingAtPickupMember> waitingAtPickupMembers;
  final String? waitingAtPickupLabel;
  final int spottedVehicleCount;
  final bool spottedVehicleByMe;
  final bool canMarkSpottedVehicle;
  final bool canClearSpottedVehicle;
  final List<SpottedVehicleMember> spottedVehicleMembers;
  final String? spottedVehicleLabel;
  final int walkingToPickupCount;
  final bool walkingToPickupByMe;
  final bool canMarkWalkingToPickup;
  final bool canClearWalkingToPickup;
  final List<WalkingToPickupMember> walkingToPickupMembers;
  final String? walkingToPickupLabel;
  final int boardedCount;
  final bool boardedByMe;
  final bool canMarkBoarded;
  final bool suggestMarkBoarded;
  final String? suggestMarkBoardedLabel;
  final bool canClearBoarded;
  final List<BoardedMember> boardedMembers;
  final String? boardedLabel;
  final int passengerArrivedAtWorksiteCount;
  final bool passengerArrivedAtWorksiteByMe;
  final bool canMarkPassengerArrivedAtWorksite;
  final bool canClearPassengerArrivedAtWorksite;
  final List<PassengerArrivedAtWorksiteMember> passengerArrivedAtWorksiteMembers;
  final String? passengerArrivedAtWorksiteLabel;
  final bool allBoardedArrivedAtWorksite;
  final String? allBoardedArrivedAtWorksiteLabel;
  final int? seatCapacity;
  final int confirmedCount;
  final bool confirmedByMe;
  final List<ConfirmedTravellingMember> confirmedMembers;
  final String? confirmedLabel;
  final int awaitingConfirmationCount;
  final bool awaitingConfirmationByMe;
  final List<AwaitingConfirmationMember> awaitingConfirmationMembers;
  final String? awaitingConfirmationLabel;
  final String? seatFillLabel;
  final DateTime? driverDepartedForPickupAt;
  final DateTime? driverArrivedAtPickupAt;
  final DateTime? driverUnderwayToWorksiteAt;
  final DateTime? driverArrivedAtWorksiteAt;
  final bool driverEnRouteToPickup;
  final bool driverArrivedAtPickup;
  final DateTime? driverLookingAtPickupAt;
  final bool driverLookingAtPickup;
  final DateTime? driverLastCallAt;
  final bool driverLastCall;
  final DateTime? driverReadyToBoardAt;
  final bool driverReadyToBoard;
  final bool driverUnderwayToWorksite;
  final bool driverArrivedAtWorksite;
  final bool canMarkDriverEnRoute;
  final bool canClearDriverEnRoute;
  final bool canMarkDriverArrived;
  final bool canClearDriverArrived;
  final bool canMarkDriverLooking;
  final bool canClearDriverLooking;
  final bool canMarkDriverLastCall;
  final bool canClearDriverLastCall;
  final bool canMarkDriverReadyToBoard;
  final bool canClearDriverReadyToBoard;
  final bool canMarkJourneyUnderway;
  final bool canClearJourneyUnderway;
  final bool allTravellingBoarded;
  final String? allTravellingBoardedLabel;
  final bool suggestMarkJourneyUnderway;
  final String? suggestMarkJourneyUnderwayLabel;
  final bool canMarkArrivedAtWorksite;
  final bool canClearArrivedAtWorksite;
  final bool suggestMarkArrivedAtWorksite;
  final String? suggestMarkArrivedAtWorksiteLabel;
  final bool suggestLeaveFeedback;
  final String? suggestLeaveFeedbackLabel;
  final bool journeyCompleted;
  final DateTime? journeyCompletedAt;
  final String? driverEnRouteAgeLabel;
  final bool driverEnRouteMayBeStale;
  final String? driverArrivedAtPickupAgeLabel;
  final bool driverArrivedAtPickupMayBeStale;
  final String? driverLookingAgeLabel;
  final bool driverLookingMayBeStale;
  final String? driverLastCallAgeLabel;
  final bool driverLastCallMayBeStale;
  final String? driverReadyToBoardAgeLabel;
  final bool driverReadyToBoardMayBeStale;
  final String? walkingToPickupAgeLabel;
  final bool walkingToPickupMayBeStale;
  final String? waitingAtPickupAgeLabel;
  final bool waitingAtPickupMayBeStale;
  final String? spottedVehicleAgeLabel;
  final bool spottedVehicleMayBeStale;
  final String? boardedAgeLabel;
  final bool boardedMayBeStale;
  final String? passengerArrivedAtWorksiteAgeLabel;
  final bool passengerArrivedAtWorksiteMayBeStale;
  final String? passengerDelayedAgeLabel;
  final bool passengerDelayedMayBeStale;
  final String? driverDelayedAgeLabel;
  final bool driverDelayedMayBeStale;
  final String? meetingPointAcknowledgedAgeLabel;
  final bool meetingPointAcknowledgedMayBeStale;
  final String? skippedTodayAgeLabel;
  final bool skippedTodayMayBeStale;
  final String? thankedDriverAgeLabel;
  final bool thankedDriverMayBeStale;
  final String? feedbackSubmittedAgeLabel;
  final bool feedbackSubmittedMayBeStale;
  final String? driverUnderwayAgeLabel;
  final bool driverUnderwayMayBeStale;
  final String? driverArrivedAtWorksiteAgeLabel;
  final bool driverArrivedAtWorksiteMayBeStale;
  final String? journeyCompletedAgeLabel;
  final bool canMarkJourneyComplete;
  final bool canClearJourneyComplete;
  final DateTime? journeyCompleteExpiresAt;
  final String? journeyCompleteWorkingDayNote;
  final bool suggestMarkJourneyComplete;
  final String? suggestMarkJourneyCompleteLabel;
  final bool suggestCopyTripSummary;
  final String? suggestCopyTripSummaryLabel;
  final int thanksCount;
  final bool thankedByMe;
  final bool canThankDriver;
  final bool canClearThanks;
  final DateTime? thanksExpiresAt;
  final String? thanksWorkingDayNote;
  final List<ThanksMember> thanksMembers;
  final String? thanksLabel;
  final bool allEligibleThanked;
  final String? allEligibleThankedLabel;
  final int thanksPendingCount;
  final List<ThanksPendingMember> thanksPendingMembers;
  final String? thanksPendingLabel;
  final bool suggestThankDriver;
  final String? suggestThankDriverLabel;
  final bool suggestCostShareAfterThanks;
  final String? suggestCostShareAfterThanksLabel;
  final String? costShareAgreement;
  final int? costShareAmountPence;
  final String? costShareDisclaimer;
  final DateTime? driverDelayedAt;
  final int? driverDelayMinutes;
  final bool driverDelayed;
  final bool canMarkDriverDelayed;
  final bool canClearDriverDelayed;
  final String? driverDelayLeg;
  final String? driverDelayLabel;
  final int passengerDelayedCount;
  final bool passengerDelayedByMe;
  final int? passengerDelayMinutes;
  final String? passengerDelayLabel;
  final String? passengerDelaySummaryLabel;
  final List<PassengerDelayedMember> passengerDelayedMembers;
  final bool canMarkPassengerDelayed;
  final bool canClearPassengerDelayed;
  final String? delayWorkingDayNote;
  final int skippedTodayCount;
  final bool skippedTodayByMe;
  final bool canSkipToday;
  final bool canClearSkipToday;
  final String? skipWorkingDayNote;
  final List<SkippedTodayMember> skippedTodayMembers;
  final String? skippedTodayLabel;
  final int expectedAtPickupCount;
  final bool expectedAtPickupByMe;
  final List<ExpectedAtPickupMember> expectedAtPickupMembers;
  final String? expectedAtPickupLabel;
  final int travellingToWorksiteCount;
  final bool travellingToWorksiteByMe;
  final List<TravellingToWorksiteMember> travellingToWorksiteMembers;
  final String? travellingToWorksiteLabel;
  final List<CommuteFeedbackTarget> feedbackTargets;
  final bool canLeaveFeedback;
  final bool canClearFeedback;
  final bool canChangeFeedback;
  final List<CommuteFeedbackTagOption> feedbackTagOptions;
  final int feedbackPendingCount;
  final List<FeedbackPendingMember> feedbackPendingMembers;
  final String? feedbackPendingLabel;
  final DateTime? feedbackExpiresAt;
  final String? feedbackWorkingDayNote;
  final String? progressPhase;
  final String? progressLabel;
  final String? lastRefreshedLabel;
  final String? progressStaleHint;
  final bool suggestRefreshStaleSignal;
  final String? suggestRefreshStaleSignalLabel;
  final bool suggestRefreshStaleReadiness;
  final String? suggestRefreshStaleReadinessLabel;
  final bool suggestRefreshStaleWalkingToPickup;
  final bool suggestRefreshStaleWaitingAtPickup;
  final bool suggestRefreshStaleSpottedVehicle;
  final bool suggestRefreshStaleBoarded;
  final bool suggestRefreshStaleDriverDelayed;
  final bool suggestRefreshStalePassengerDelayed;
  final String? suggestRefreshStaleDelayLabel;
  final bool suggestRefreshStaleSkipToday;
  final String? suggestRefreshStaleSkipTodayLabel;
  final bool suggestRefreshStaleMeetingPointAck;
  final String? suggestRefreshStaleMeetingPointAckLabel;
  final bool suggestRefreshStaleThanks;
  final String? suggestRefreshStaleThanksLabel;
  final bool suggestRefreshStaleFeedback;
  final String? suggestRefreshStaleFeedbackLabel;
  final List<TripProgressStep> progressSteps;
  final String? departureWindow;
  final String? plannedPickupLabel;
  final String? plannedDestinationLabel;
  final String? vehicleSummary;
  final String? vehicleColour;
  final String? vehicleRegistration;
  final String? vehicleDisplay;
  final String? driverFirstName;
  final String? worksiteName;
  final String? workplaceName;
  final double? worksiteApproxLatitude;
  final double? worksiteApproxLongitude;
  final String? timingNote;
  final String? summaryCopy;

  bool get hasMappedPublicLandmark =>
      meetingPlaceId != null &&
      meetingPlaceApproxLatitude != null &&
      meetingPlaceApproxLongitude != null;

  bool get hasMappedWorksite =>
      worksiteApproxLatitude != null && worksiteApproxLongitude != null;

  factory JourneyTripCard.fromJson(Map<String, dynamic> json) => JourneyTripCard(
        meetingPointLabel: json['meetingPointLabel'] as String?,
        pickupRecognitionNote: json['pickupRecognitionNote'] as String?,
        meetingPlaceId: json['meetingPlaceId'] as String?,
        meetingPlaceApproxLatitude:
            (json['meetingPlaceApproxLatitude'] as num?)?.toDouble(),
        meetingPlaceApproxLongitude:
            (json['meetingPlaceApproxLongitude'] as num?)?.toDouble(),
        meetingPointAcknowledgedCount:
            json['meetingPointAcknowledgedCount'] as int? ?? 0,
        meetingPointAcknowledgedByMe:
            json['meetingPointAcknowledgedByMe'] == true,
        canClearMeetingPointAcknowledged:
            json['canClearMeetingPointAcknowledged'] == true,
        meetingPointAcknowledgedMembers:
            (json['meetingPointAcknowledgedMembers'] as List<dynamic>? ??
                    const [])
                .map((item) => MeetingPointAcknowledgedMember.fromJson(
                    item as Map<String, dynamic>))
                .toList(),
        meetingPointAcknowledgedLabel:
            json['meetingPointAcknowledgedLabel'] as String?,
        waitingAtPickupCount: json['waitingAtPickupCount'] as int? ?? 0,
        waitingAtPickupByMe: json['waitingAtPickupByMe'] == true,
        canMarkWaitingAtPickup: json['canMarkWaitingAtPickup'] == true,
        suggestMarkWaitingAtPickup: json['suggestMarkWaitingAtPickup'] == true,
        suggestMarkWaitingAtPickupLabel:
            json['suggestMarkWaitingAtPickupLabel'] as String?,
        canClearWaitingAtPickup: json['canClearWaitingAtPickup'] == true,
        waitingAtPickupMembers: (json['waitingAtPickupMembers'] as List<dynamic>? ?? const [])
            .map((item) => WaitingAtPickupMember.fromJson(item as Map<String, dynamic>))
            .toList(),
        waitingAtPickupLabel: json['waitingAtPickupLabel'] as String?,
        spottedVehicleCount: json['spottedVehicleCount'] as int? ?? 0,
        spottedVehicleByMe: json['spottedVehicleByMe'] == true,
        canMarkSpottedVehicle: json['canMarkSpottedVehicle'] == true,
        canClearSpottedVehicle: json['canClearSpottedVehicle'] == true,
        spottedVehicleMembers:
            (json['spottedVehicleMembers'] as List<dynamic>? ?? const [])
                .map((item) =>
                    SpottedVehicleMember.fromJson(item as Map<String, dynamic>))
                .toList(),
        spottedVehicleLabel: json['spottedVehicleLabel'] as String?,
        walkingToPickupCount: json['walkingToPickupCount'] as int? ?? 0,
        walkingToPickupByMe: json['walkingToPickupByMe'] == true,
        canMarkWalkingToPickup: json['canMarkWalkingToPickup'] == true,
        canClearWalkingToPickup: json['canClearWalkingToPickup'] == true,
        walkingToPickupMembers: (json['walkingToPickupMembers'] as List<dynamic>? ?? const [])
            .map((item) => WalkingToPickupMember.fromJson(item as Map<String, dynamic>))
            .toList(),
        walkingToPickupLabel: json['walkingToPickupLabel'] as String?,
        boardedCount: json['boardedCount'] as int? ?? 0,
        boardedByMe: json['boardedByMe'] == true,
        canMarkBoarded: json['canMarkBoarded'] == true,
        suggestMarkBoarded: json['suggestMarkBoarded'] == true,
        suggestMarkBoardedLabel: json['suggestMarkBoardedLabel'] as String?,
        canClearBoarded: json['canClearBoarded'] == true,
        boardedMembers: (json['boardedMembers'] as List<dynamic>? ?? const [])
            .map((item) => BoardedMember.fromJson(item as Map<String, dynamic>))
            .toList(),
        boardedLabel: json['boardedLabel'] as String?,
        passengerArrivedAtWorksiteCount:
            json['passengerArrivedAtWorksiteCount'] as int? ?? 0,
        passengerArrivedAtWorksiteByMe:
            json['passengerArrivedAtWorksiteByMe'] == true,
        canMarkPassengerArrivedAtWorksite:
            json['canMarkPassengerArrivedAtWorksite'] == true,
        canClearPassengerArrivedAtWorksite:
            json['canClearPassengerArrivedAtWorksite'] == true,
        passengerArrivedAtWorksiteMembers:
            (json['passengerArrivedAtWorksiteMembers'] as List<dynamic>? ??
                    const [])
                .map((item) => PassengerArrivedAtWorksiteMember.fromJson(
                    item as Map<String, dynamic>))
                .toList(),
        passengerArrivedAtWorksiteLabel:
            json['passengerArrivedAtWorksiteLabel'] as String?,
        allBoardedArrivedAtWorksite:
            json['allBoardedArrivedAtWorksite'] == true,
        allBoardedArrivedAtWorksiteLabel:
            json['allBoardedArrivedAtWorksiteLabel'] as String?,
        seatCapacity: json['seatCapacity'] as int?,
        confirmedCount: json['confirmedCount'] as int? ?? 0,
        confirmedByMe: json['confirmedByMe'] == true,
        confirmedMembers: (json['confirmedMembers'] as List<dynamic>? ?? const [])
            .map((item) => ConfirmedTravellingMember.fromJson(
                item as Map<String, dynamic>))
            .toList(),
        confirmedLabel: json['confirmedLabel'] as String?,
        awaitingConfirmationCount:
            json['awaitingConfirmationCount'] as int? ?? 0,
        awaitingConfirmationByMe: json['awaitingConfirmationByMe'] == true,
        awaitingConfirmationMembers:
            (json['awaitingConfirmationMembers'] as List<dynamic>? ?? const [])
                .map((item) => AwaitingConfirmationMember.fromJson(
                    item as Map<String, dynamic>))
                .toList(),
        awaitingConfirmationLabel: json['awaitingConfirmationLabel'] as String?,
        seatFillLabel: json['seatFillLabel'] as String?,
        driverDepartedForPickupAt: json['driverDepartedForPickupAt'] == null
            ? null
            : DateTime.tryParse(json['driverDepartedForPickupAt'] as String),
        driverArrivedAtPickupAt: json['driverArrivedAtPickupAt'] == null
            ? null
            : DateTime.tryParse(json['driverArrivedAtPickupAt'] as String),
        driverUnderwayToWorksiteAt: json['driverUnderwayToWorksiteAt'] == null
            ? null
            : DateTime.tryParse(json['driverUnderwayToWorksiteAt'] as String),
        driverArrivedAtWorksiteAt: json['driverArrivedAtWorksiteAt'] == null
            ? null
            : DateTime.tryParse(json['driverArrivedAtWorksiteAt'] as String),
        driverEnRouteToPickup: json['driverEnRouteToPickup'] == true,
        driverArrivedAtPickup: json['driverArrivedAtPickup'] == true,
        driverLookingAtPickupAt: json['driverLookingAtPickupAt'] == null
            ? null
            : DateTime.tryParse(json['driverLookingAtPickupAt'] as String),
        driverLookingAtPickup: json['driverLookingAtPickup'] == true,
        driverLastCallAt: json['driverLastCallAt'] == null
            ? null
            : DateTime.tryParse(json['driverLastCallAt'] as String),
        driverLastCall: json['driverLastCall'] == true,
        driverReadyToBoardAt: json['driverReadyToBoardAt'] == null
            ? null
            : DateTime.tryParse(json['driverReadyToBoardAt'] as String),
        driverReadyToBoard: json['driverReadyToBoard'] == true,
        driverUnderwayToWorksite: json['driverUnderwayToWorksite'] == true,
        driverArrivedAtWorksite: json['driverArrivedAtWorksite'] == true,
        canMarkDriverEnRoute: json['canMarkDriverEnRoute'] == true,
        canClearDriverEnRoute: json['canClearDriverEnRoute'] == true,
        canMarkDriverArrived: json['canMarkDriverArrived'] == true,
        canClearDriverArrived: json['canClearDriverArrived'] == true,
        canMarkDriverLooking: json['canMarkDriverLooking'] == true,
        canClearDriverLooking: json['canClearDriverLooking'] == true,
        canMarkDriverLastCall: json['canMarkDriverLastCall'] == true,
        canMarkDriverReadyToBoard: json['canMarkDriverReadyToBoard'] == true,
        canClearDriverReadyToBoard: json['canClearDriverReadyToBoard'] == true,
        canClearDriverLastCall: json['canClearDriverLastCall'] == true,
        canMarkJourneyUnderway: json['canMarkJourneyUnderway'] == true,
        canClearJourneyUnderway: json['canClearJourneyUnderway'] == true,
        allTravellingBoarded: json['allTravellingBoarded'] == true,
        allTravellingBoardedLabel: json['allTravellingBoardedLabel'] as String?,
        suggestMarkJourneyUnderway: json['suggestMarkJourneyUnderway'] == true,
        suggestMarkJourneyUnderwayLabel:
            json['suggestMarkJourneyUnderwayLabel'] as String?,
        canMarkArrivedAtWorksite: json['canMarkArrivedAtWorksite'] == true,
        canClearArrivedAtWorksite: json['canClearArrivedAtWorksite'] == true,
        suggestMarkArrivedAtWorksite:
            json['suggestMarkArrivedAtWorksite'] == true,
        suggestMarkArrivedAtWorksiteLabel:
            json['suggestMarkArrivedAtWorksiteLabel'] as String?,
        suggestLeaveFeedback: json['suggestLeaveFeedback'] == true,
        suggestLeaveFeedbackLabel:
            json['suggestLeaveFeedbackLabel'] as String?,
        journeyCompleted: json['journeyCompleted'] == true,
        journeyCompletedAt: json['journeyCompletedAt'] == null
            ? null
            : DateTime.tryParse(json['journeyCompletedAt'] as String),
        driverEnRouteAgeLabel: json['driverEnRouteAgeLabel'] as String?,
        driverEnRouteMayBeStale: json['driverEnRouteMayBeStale'] == true,
        driverArrivedAtPickupAgeLabel:
            json['driverArrivedAtPickupAgeLabel'] as String?,
        driverArrivedAtPickupMayBeStale: json['driverArrivedAtPickupMayBeStale'] == true,
        driverLookingAgeLabel: json['driverLookingAgeLabel'] as String?,
        driverLookingMayBeStale: json['driverLookingMayBeStale'] == true,
        driverLastCallAgeLabel: json['driverLastCallAgeLabel'] as String?,
        driverLastCallMayBeStale: json['driverLastCallMayBeStale'] == true,
        driverReadyToBoardAgeLabel:
            json['driverReadyToBoardAgeLabel'] as String?,
        driverReadyToBoardMayBeStale: json['driverReadyToBoardMayBeStale'] == true,
        walkingToPickupAgeLabel: json['walkingToPickupAgeLabel'] as String?,
        walkingToPickupMayBeStale: json['walkingToPickupMayBeStale'] == true,
        waitingAtPickupAgeLabel: json['waitingAtPickupAgeLabel'] as String?,
        waitingAtPickupMayBeStale: json['waitingAtPickupMayBeStale'] == true,
        spottedVehicleAgeLabel: json['spottedVehicleAgeLabel'] as String?,
        spottedVehicleMayBeStale: json['spottedVehicleMayBeStale'] == true,
        boardedAgeLabel: json['boardedAgeLabel'] as String?,
        boardedMayBeStale: json['boardedMayBeStale'] == true,
        passengerArrivedAtWorksiteAgeLabel:
            json['passengerArrivedAtWorksiteAgeLabel'] as String?,
        passengerArrivedAtWorksiteMayBeStale: json['passengerArrivedAtWorksiteMayBeStale'] == true,
        passengerDelayedAgeLabel: json['passengerDelayedAgeLabel'] as String?,
        passengerDelayedMayBeStale: json['passengerDelayedMayBeStale'] == true,
        driverDelayedAgeLabel: json['driverDelayedAgeLabel'] as String?,
        driverDelayedMayBeStale: json['driverDelayedMayBeStale'] == true,
        meetingPointAcknowledgedAgeLabel:
            json['meetingPointAcknowledgedAgeLabel'] as String?,
        meetingPointAcknowledgedMayBeStale:
            json['meetingPointAcknowledgedMayBeStale'] == true,
        skippedTodayAgeLabel: json['skippedTodayAgeLabel'] as String?,
        skippedTodayMayBeStale: json['skippedTodayMayBeStale'] == true,
        thankedDriverAgeLabel: json['thankedDriverAgeLabel'] as String?,
        thankedDriverMayBeStale: json['thankedDriverMayBeStale'] == true,
        feedbackSubmittedAgeLabel:
            json['feedbackSubmittedAgeLabel'] as String?,
        feedbackSubmittedMayBeStale:
            json['feedbackSubmittedMayBeStale'] == true,
        driverUnderwayAgeLabel: json['driverUnderwayAgeLabel'] as String?,
        driverUnderwayMayBeStale: json['driverUnderwayMayBeStale'] == true,
        driverArrivedAtWorksiteAgeLabel:
            json['driverArrivedAtWorksiteAgeLabel'] as String?,
        driverArrivedAtWorksiteMayBeStale: json['driverArrivedAtWorksiteMayBeStale'] == true,
        journeyCompletedAgeLabel: json['journeyCompletedAgeLabel'] as String?,
        canMarkJourneyComplete: json['canMarkJourneyComplete'] == true,
        canClearJourneyComplete: json['canClearJourneyComplete'] == true,
        journeyCompleteExpiresAt: json['journeyCompleteExpiresAt'] == null
            ? null
            : DateTime.tryParse(json['journeyCompleteExpiresAt'] as String),
        journeyCompleteWorkingDayNote:
            json['journeyCompleteWorkingDayNote'] as String?,
        suggestMarkJourneyComplete:
            json['suggestMarkJourneyComplete'] == true,
        suggestMarkJourneyCompleteLabel:
            json['suggestMarkJourneyCompleteLabel'] as String?,
        suggestCopyTripSummary: json['suggestCopyTripSummary'] == true,
        suggestCopyTripSummaryLabel:
            json['suggestCopyTripSummaryLabel'] as String?,
        thanksCount: json['thanksCount'] as int? ?? 0,
        thankedByMe: json['thankedByMe'] == true,
        canThankDriver: json['canThankDriver'] == true,
        canClearThanks: json['canClearThanks'] == true,
        thanksExpiresAt: json['thanksExpiresAt'] == null
            ? null
            : DateTime.tryParse(json['thanksExpiresAt'] as String),
        thanksWorkingDayNote: json['thanksWorkingDayNote'] as String?,
        thanksMembers: (json['thanksMembers'] as List<dynamic>? ?? const [])
            .map((item) => ThanksMember.fromJson(item as Map<String, dynamic>))
            .toList(),
        thanksLabel: json['thanksLabel'] as String?,
        allEligibleThanked: json['allEligibleThanked'] == true,
        allEligibleThankedLabel: json['allEligibleThankedLabel'] as String?,
        thanksPendingCount: json['thanksPendingCount'] as int? ?? 0,
        thanksPendingMembers:
            (json['thanksPendingMembers'] as List<dynamic>? ?? const [])
                .map((item) => ThanksPendingMember.fromJson(
                    item as Map<String, dynamic>))
                .toList(),
        thanksPendingLabel: json['thanksPendingLabel'] as String?,
        suggestThankDriver: json['suggestThankDriver'] == true,
        suggestThankDriverLabel: json['suggestThankDriverLabel'] as String?,
        suggestCostShareAfterThanks:
            json['suggestCostShareAfterThanks'] == true,
        suggestCostShareAfterThanksLabel:
            json['suggestCostShareAfterThanksLabel'] as String?,
        costShareAgreement: json['costShareAgreement'] as String?,
        costShareAmountPence: json['costShareAmountPence'] as int?,
        costShareDisclaimer: json['costShareDisclaimer'] as String?,
        driverDelayedAt: json['driverDelayedAt'] == null
            ? null
            : DateTime.tryParse(json['driverDelayedAt'] as String),
        driverDelayMinutes: json['driverDelayMinutes'] as int?,
        driverDelayed: json['driverDelayed'] == true,
        canMarkDriverDelayed: json['canMarkDriverDelayed'] == true,
        canClearDriverDelayed: json['canClearDriverDelayed'] == true,
        driverDelayLeg: json['driverDelayLeg'] as String?,
        driverDelayLabel: json['driverDelayLabel'] as String?,
        passengerDelayedCount: json['passengerDelayedCount'] as int? ?? 0,
        passengerDelayedByMe: json['passengerDelayedByMe'] == true,
        passengerDelayMinutes: json['passengerDelayMinutes'] as int?,
        passengerDelayLabel: json['passengerDelayLabel'] as String?,
        passengerDelaySummaryLabel: json['passengerDelaySummaryLabel'] as String?,
        passengerDelayedMembers:
            (json['passengerDelayedMembers'] as List<dynamic>? ?? const [])
                .map((item) =>
                    PassengerDelayedMember.fromJson(item as Map<String, dynamic>))
                .toList(),
        canMarkPassengerDelayed: json['canMarkPassengerDelayed'] == true,
        canClearPassengerDelayed: json['canClearPassengerDelayed'] == true,
        delayWorkingDayNote: json['delayWorkingDayNote'] as String?,
        skippedTodayCount: json['skippedTodayCount'] as int? ?? 0,
        skippedTodayByMe: json['skippedTodayByMe'] == true,
        canSkipToday: json['canSkipToday'] == true,
        canClearSkipToday: json['canClearSkipToday'] == true,
        skipWorkingDayNote: json['skipWorkingDayNote'] as String?,
        skippedTodayMembers: (json['skippedTodayMembers'] as List<dynamic>? ?? const [])
            .map((item) => SkippedTodayMember.fromJson(item as Map<String, dynamic>))
            .toList(),
        skippedTodayLabel: json['skippedTodayLabel'] as String?,
        expectedAtPickupCount: json['expectedAtPickupCount'] as int? ?? 0,
        expectedAtPickupByMe: json['expectedAtPickupByMe'] == true,
        expectedAtPickupMembers:
            (json['expectedAtPickupMembers'] as List<dynamic>? ?? const [])
                .map((item) =>
                    ExpectedAtPickupMember.fromJson(item as Map<String, dynamic>))
                .toList(),
        expectedAtPickupLabel: json['expectedAtPickupLabel'] as String?,
        travellingToWorksiteCount:
            json['travellingToWorksiteCount'] as int? ?? 0,
        travellingToWorksiteByMe: json['travellingToWorksiteByMe'] == true,
        travellingToWorksiteMembers:
            (json['travellingToWorksiteMembers'] as List<dynamic>? ?? const [])
                .map((item) => TravellingToWorksiteMember.fromJson(
                    item as Map<String, dynamic>))
                .toList(),
        travellingToWorksiteLabel:
            json['travellingToWorksiteLabel'] as String?,
        feedbackTargets: (json['feedbackTargets'] as List<dynamic>? ?? const [])
            .whereType<Map<String, dynamic>>()
            .map(CommuteFeedbackTarget.fromJson)
            .toList(),
        canLeaveFeedback: json['canLeaveFeedback'] == true,
        canClearFeedback: json['canClearFeedback'] == true,
        canChangeFeedback: json['canChangeFeedback'] == true,
        feedbackTagOptions:
            (json['feedbackTagOptions'] as List<dynamic>? ?? const [])
                .whereType<Map<String, dynamic>>()
                .map(CommuteFeedbackTagOption.fromJson)
                .toList(),
        feedbackPendingCount: json['feedbackPendingCount'] as int? ?? 0,
        feedbackPendingMembers:
            (json['feedbackPendingMembers'] as List<dynamic>? ?? const [])
                .map((item) => FeedbackPendingMember.fromJson(
                    item as Map<String, dynamic>))
                .toList(),
        feedbackPendingLabel: json['feedbackPendingLabel'] as String?,
        feedbackExpiresAt: json['feedbackExpiresAt'] == null
            ? null
            : DateTime.tryParse(json['feedbackExpiresAt'] as String),
        feedbackWorkingDayNote: json['feedbackWorkingDayNote'] as String?,
        progressPhase: json['progressPhase'] as String?,
        progressLabel: json['progressLabel'] as String?,
        lastRefreshedLabel: json['lastRefreshedLabel'] as String?,
        progressStaleHint: json['progressStaleHint'] as String?,
        suggestRefreshStaleSignal: json['suggestRefreshStaleSignal'] == true,
        suggestRefreshStaleSignalLabel:
            json['suggestRefreshStaleSignalLabel'] as String?,
        suggestRefreshStaleReadiness:
            json['suggestRefreshStaleReadiness'] == true,
        suggestRefreshStaleReadinessLabel:
            json['suggestRefreshStaleReadinessLabel'] as String?,
        suggestRefreshStaleWalkingToPickup:
            json['suggestRefreshStaleWalkingToPickup'] == true,
        suggestRefreshStaleWaitingAtPickup:
            json['suggestRefreshStaleWaitingAtPickup'] == true,
        suggestRefreshStaleSpottedVehicle:
            json['suggestRefreshStaleSpottedVehicle'] == true,
        suggestRefreshStaleBoarded: json['suggestRefreshStaleBoarded'] == true,
        suggestRefreshStaleDriverDelayed:
            json['suggestRefreshStaleDriverDelayed'] == true,
        suggestRefreshStalePassengerDelayed:
            json['suggestRefreshStalePassengerDelayed'] == true,
        suggestRefreshStaleDelayLabel:
            json['suggestRefreshStaleDelayLabel'] as String?,
        suggestRefreshStaleSkipToday:
            json['suggestRefreshStaleSkipToday'] == true,
        suggestRefreshStaleSkipTodayLabel:
            json['suggestRefreshStaleSkipTodayLabel'] as String?,
        suggestRefreshStaleMeetingPointAck:
            json['suggestRefreshStaleMeetingPointAck'] == true,
        suggestRefreshStaleMeetingPointAckLabel:
            json['suggestRefreshStaleMeetingPointAckLabel'] as String?,
        suggestRefreshStaleThanks: json['suggestRefreshStaleThanks'] == true,
        suggestRefreshStaleThanksLabel:
            json['suggestRefreshStaleThanksLabel'] as String?,
        suggestRefreshStaleFeedback:
            json['suggestRefreshStaleFeedback'] == true,
        suggestRefreshStaleFeedbackLabel:
            json['suggestRefreshStaleFeedbackLabel'] as String?,
        progressSteps: (json['progressSteps'] as List<dynamic>? ?? const [])
            .whereType<Map<String, dynamic>>()
            .map(TripProgressStep.fromJson)
            .toList(),
        departureWindow: json['departureWindow'] as String?,
        plannedPickupLabel: json['plannedPickupLabel'] as String?,
        plannedDestinationLabel: json['plannedDestinationLabel'] as String?,
        vehicleSummary: json['vehicleSummary'] as String?,
        vehicleColour: json['vehicleColour'] as String?,
        vehicleRegistration: json['vehicleRegistration'] as String?,
        vehicleDisplay: json['vehicleDisplay'] as String?,
        driverFirstName: json['driverFirstName'] as String?,
        worksiteName: json['worksiteName'] as String?,
        workplaceName: json['workplaceName'] as String?,
        worksiteApproxLatitude:
            (json['worksiteApproxLatitude'] as num?)?.toDouble(),
        worksiteApproxLongitude:
            (json['worksiteApproxLongitude'] as num?)?.toDouble(),
        timingNote: json['timingNote'] as String?,
        summaryCopy: json['summaryCopy'] as String?,
      );
}

class JourneyOccurrence {
  const JourneyOccurrence({
    required this.id,
    required this.circleId,
    required this.date,
    required this.departureWindowStartMinutes,
    required this.departureWindowEndMinutes,
    required this.arrivalTargetMinutes,
    required this.worksiteId,
    required this.status,
    required this.memberIds,
    required this.backupPlan,
    this.attendance = const [],
    this.cancellation,
    this.tripCard,
    this.direction = 'outbound',
  });

  final String id;
  final String circleId;
  final DateTime date;
  final int departureWindowStartMinutes;
  final int departureWindowEndMinutes;
  final int arrivalTargetMinutes;
  final String worksiteId;
  final JourneyStatus status;
  final List<String> memberIds;
  final List<JourneyAttendance> attendance;
  final JourneyBackupPlan backupPlan;
  final CancellationRecord? cancellation;
  final JourneyTripCard? tripCard;
  final String direction;

  bool get isReturnRide => direction == 'returning';

  int get confirmedCount => attendance
      .where((item) => item.status == JourneyAttendanceStatus.confirmed)
      .length;

  JourneyOccurrence copyWith({
    JourneyStatus? status,
    List<JourneyAttendance>? attendance,
    JourneyBackupPlan? backupPlan,
    CancellationRecord? cancellation,
    JourneyTripCard? tripCard,
  }) => JourneyOccurrence(
    id: id,
    circleId: circleId,
    date: date,
    departureWindowStartMinutes: departureWindowStartMinutes,
    departureWindowEndMinutes: departureWindowEndMinutes,
    arrivalTargetMinutes: arrivalTargetMinutes,
    worksiteId: worksiteId,
    status: status ?? this.status,
    memberIds: memberIds,
    attendance: attendance ?? this.attendance,
    backupPlan: backupPlan ?? this.backupPlan,
    cancellation: cancellation ?? this.cancellation,
    tripCard: tripCard ?? this.tripCard,
    direction: direction,
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'circleId': circleId,
    'date': date.toIso8601String(),
    'departureWindowStartMinutes': departureWindowStartMinutes,
    'departureWindowEndMinutes': departureWindowEndMinutes,
    'arrivalTargetMinutes': arrivalTargetMinutes,
    'worksiteId': worksiteId,
    'status': status.name,
    'direction': direction,
    'memberIds': memberIds,
    'attendance': attendance.map((item) => item.toJson()).toList(),
    'backupPlan': backupPlan.toJson(),
    'cancellation': cancellation?.toJson(),
  };

  factory JourneyOccurrence.fromJson(Map<String, dynamic> json) =>
      JourneyOccurrence(
        id: json['id'] as String,
        circleId: json['circleId'] as String,
        date: DateTime.parse(json['date'] as String),
        departureWindowStartMinutes: json['departureWindowStartMinutes'] as int,
        departureWindowEndMinutes: json['departureWindowEndMinutes'] as int,
        arrivalTargetMinutes: json['arrivalTargetMinutes'] as int,
        worksiteId: json['worksiteId'] as String,
        status: JourneyStatus.values.byName(json['status'] as String),
        direction: json['direction'] as String? ?? 'outbound',
        memberIds: (json['memberIds'] as List<dynamic>).cast<String>(),
        attendance: (json['attendance'] as List<dynamic>? ?? const [])
            .map(
              (item) =>
                  JourneyAttendance.fromJson(item as Map<String, dynamic>),
            )
            .toList(),
        backupPlan: JourneyBackupPlan.fromJson(
          json['backupPlan'] as Map<String, dynamic>,
        ),
        cancellation: json['cancellation'] == null
            ? null
            : CancellationRecord.fromJson(
                json['cancellation'] as Map<String, dynamic>,
              ),
        tripCard: json['tripCard'] is Map<String, dynamic>
            ? JourneyTripCard.fromJson(json['tripCard'] as Map<String, dynamic>)
            : null,
      );
}
