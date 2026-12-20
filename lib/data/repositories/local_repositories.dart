import '../../core/constants/app_constants.dart';
import '../../core/utils/formatters.dart';
import '../mock/mock_data.dart';
import '../models/app_state.dart';
import '../models/commute.dart';
import '../models/commute_circle.dart';
import '../models/commute_request.dart';
import '../models/commuter_profile.dart';
import '../models/journey.dart';
import '../models/meeting_place.dart';
import '../models/message_thread.dart';
import '../models/notification_record.dart';
import '../models/match_result.dart';
import '../models/recent_journey.dart';
import '../models/recent_journey_page.dart';
import '../models/reliability_profile.dart';
import '../models/ride_request.dart';
import '../models/workplace.dart';
import '../models/workplace_verification.dart';
import '../services/local_storage_service.dart';
import '../services/matching_service.dart';
import 'repository_interfaces.dart';

class MockWorkplaceRepository implements WorkplaceRepository {
  @override
  List<Workplace> getWorkplaces() => MockData.workplaces;

  @override
  List<String> getHomeAreas() => MockData.areas;

  @override
  String corridorFor(String homeArea) =>
      MockData.areaCorridors[homeArea] ?? '$homeArea corridor';

  @override
  Workplace? findWorkplace(String id) {
    for (final workplace in MockData.workplaces) {
      if (workplace.id == id) return workplace;
    }
    return null;
  }

  @override
  Worksite? findWorksite(String id) {
    for (final workplace in MockData.workplaces) {
      for (final worksite in workplace.worksites) {
        if (worksite.id == id) return worksite;
      }
    }
    return null;
  }
}

class MockProfileRepository implements ProfileRepository {
  @override
  List<CommuterProfile> getCommuters() => MockData.commuters;

  @override
  CommuterProfile getById(String id) => MockData.commuter(id);
}

class LocalCommuteRepository implements CommuteRepository {
  LocalCommuteRepository(this._storage);
  final LocalStorageService _storage;

  @override
  Future<AppState> loadState() => _storage.load();

  @override
  Future<void> saveState(AppState state) => _storage.save(state);

  @override
  Future<void> clearState() => _storage.clear();

  @override
  Commute createFor(CommuterProfile profile) => Commute(
    id: 'local-commute',
    profileId: profile.id,
    homeArea: profile.homeArea,
    worksiteId: profile.worksiteId,
    days: profile.days,
    arrivalMinutes: profile.arrivalMinutes,
    departureMinutes: profile.departureMinutes,
    recurring: true,
    publicMeetingPoint: '${profile.homeArea} public transport stop',
  );
}

class MockMatchRepository implements MatchRepository {
  const MockMatchRepository(this._matchingService);
  final MatchingService _matchingService;

  @override
  List<MatchResult> getMatches(CommuterProfile profile) =>
      _matchingService.findMatches(profile, MockData.commuters);

  @override
  MatchResult getMatch(CommuterProfile profile, String candidateId) =>
      _matchingService.score(profile, MockData.commuter(candidateId));
}

class MockRideRequestRepository implements RideRequestRepository {
  @override
  List<RideRequest> seededRequests() => MockData.seededRequests();
}

class MockCommuteCircleRepository implements CommuteCircleRepository {
  @override
  Future<RepositoryResult<List<CommuteCircle>>> getCircles() async =>
      RepositoryResult.data(MockData.commuteCircles());

  @override
  Future<RepositoryResult<CommuteCircle>> getCircle(String id) async {
    try {
      return RepositoryResult.data(MockData.circle(id));
    } on StateError {
      return const RepositoryResult.failure('Commute Circle not found.');
    }
  }

  @override
  Future<RepositoryResult<CommuteRequest>> requestToJoin({
    required List<CommuteRequest> currentRequests,
    required String requesterProfileId,
    required String circleId,
    required Commute commute,
    required CommuterProfile profile,
  }) async {
    final duplicate = currentRequests.any(
      (request) =>
          request.circleId == circleId &&
          request.requesterProfileId == requesterProfileId &&
          request.type == CommuteRequestType.joinCircle &&
          request.isActive,
    );
    if (duplicate) {
      return const RepositoryResult.failure(
        'You already have an active request for this circle.',
      );
    }
    return RepositoryResult.data(
      CommuteRequest(
        id: 'circle-${DateTime.now().microsecondsSinceEpoch}',
        requesterProfileId: requesterProfileId,
        circleId: circleId,
        type: CommuteRequestType.joinCircle,
        status: CommuteRequestStatus.pending,
        intendedDays: commute.days,
        windowStartMinutes: commute.arrivalMinutes - 45,
        windowEndMinutes: commute.arrivalMinutes,
        worksiteId: commute.worksiteId,
        seatsRequired: profile.role.canRide ? 1 : 0,
        intent: CommuteArrangementIntent.recurring,
        createdAt: DateTime.now(),
        expiresAt: DateTime.now().add(const Duration(days: 7)),
        message:
            'I would like to join this circle for my regular work commute.',
      ),
    );
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> applyMembershipDecision({
    required List<CommuteCircle> circles,
    required CommuteRequest request,
    required CommuteRequestStatus status,
  }) async {
    if (status != CommuteRequestStatus.accepted ||
        request.type != CommuteRequestType.joinCircle ||
        request.circleId == null) {
      return RepositoryResult.data(circles);
    }
    return RepositoryResult.data(
      circles.map((circle) {
        if (circle.id != request.circleId) return circle;
        final alreadyMember = circle.members.any(
          (member) => member.profileId == request.requesterProfileId,
        );
        if (alreadyMember) return circle;
        final members = [
          ...circle.members,
          CircleMember(
            profileId: request.requesterProfileId,
            role: CircleMemberRole.passenger,
          ),
        ];
        final seats = (circle.availableSeats - request.seatsRequired).clamp(
          0,
          99,
        );
        return circle.copyWith(
          members: members,
          availableSeats: seats,
          state: seats == 0
              ? CommuteCircleState.full
              : CommuteCircleState.active,
          activity: [
            CircleActivity(
              id: 'activity-${DateTime.now().microsecondsSinceEpoch}',
              label: 'Join request accepted by circle organiser',
              createdAt: DateTime.now(),
            ),
            ...circle.activity,
          ],
        );
      }).toList(),
    );
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> pauseParticipation({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
    required bool paused,
  }) async => RepositoryResult.data(
    circles.map((circle) {
      if (circle.id != circleId) return circle;
      final members = circle.members
          .map(
            (member) => member.profileId == profileId
                ? member.copyWith(
                    status: paused
                        ? CircleParticipationStatus.paused
                        : CircleParticipationStatus.active,
                  )
                : member,
          )
          .toList();
      return circle.copyWith(
        members: members,
        state: paused ? CommuteCircleState.paused : CommuteCircleState.active,
      );
    }).toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteCircle>>> leaveCircle({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  }) async => RepositoryResult.data(
    circles.map((circle) {
      if (circle.id != circleId) return circle;
      final wasMember = circle.members.any(
        (member) => member.profileId == profileId,
      );
      final members = circle.members
          .where((member) => member.profileId != profileId)
          .toList();
      return circle.copyWith(
        members: members,
        availableSeats: wasMember
            ? (circle.availableSeats + 1).clamp(0, 99)
            : circle.availableSeats,
        state: CommuteCircleState.forming,
      );
    }).toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteCircle>>> pauseCircle({
    required List<CommuteCircle> circles,
    required String circleId,
  }) async => RepositoryResult.data(
    circles
        .map(
          (circle) => circle.id == circleId
              ? circle.copyWith(state: CommuteCircleState.paused)
              : circle,
        )
        .toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteCircle>>> resumeCircle({
    required List<CommuteCircle> circles,
    required String circleId,
  }) async => RepositoryResult.data(
    circles
        .map(
          (circle) => circle.id == circleId
              ? circle.copyWith(state: CommuteCircleState.active)
              : circle,
        )
        .toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteCircle>>> updateCircleDetails({
    required List<CommuteCircle> circles,
    required String circleId,
    int? seats,
    List<int>? days,
    String? meetingPointLabel,
    String? meetingPlaceId,
    String? pickupRecognitionNote,
    bool clearPickupRecognitionNote = false,
    String? departureWindow,
    String? returnDepartureWindow,
    bool clearReturnRide = false,
    String? costShareAgreement,
    int? costShareAmountPence,
    String? idempotencyKey,
  }) async => RepositoryResult.data(
    circles
        .map(
          (circle) {
            if (circle.id != circleId) return circle;
            final parsed = departureWindow == null
                ? null
                : parseDepartureWindow(departureWindow);
            final parsedReturn = returnDepartureWindow == null
                ? null
                : parseDepartureWindow(returnDepartureWindow);
            final matched = meetingPlaceId == null
                ? null
                : localUkMeetingPlaces
                    .where((place) => place.id == meetingPlaceId)
                    .firstOrNull;
            return circle.copyWith(
              availableSeats: seats,
              days: days?.toSet(),
              meetingPointArea: meetingPointLabel ?? matched?.label,
              meetingPlaceId: meetingPlaceId ?? matched?.id,
              meetingPlaceApproxLatitude: matched?.approxLatitude,
              meetingPlaceApproxLongitude: matched?.approxLongitude,
              clearMeetingPlaceBind:
                  meetingPointLabel != null && meetingPlaceId == null,
              pickupRecognitionNote: pickupRecognitionNote,
              clearPickupRecognitionNote: clearPickupRecognitionNote,
              departureWindowStartMinutes: parsed?.start,
              departureWindowEndMinutes: parsed?.end,
              returnDepartureWindowStartMinutes: parsedReturn?.start,
              returnDepartureWindowEndMinutes: parsedReturn?.end,
              clearReturnRide: clearReturnRide,
              costShareAgreement: costShareAgreement,
              costShareAmountPence: costShareAmountPence,
            );
          },
        )
        .toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteCircle>>> nominateBackupDriver({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  }) async => RepositoryResult.data(
    circles.map((circle) {
      if (circle.id != circleId) return circle;
      final members = circle.members
          .map(
            (member) => member.profileId == profileId
                ? CircleMember(
                    profileId: member.profileId,
                    role: CircleMemberRole.backupDriver,
                    status: member.status,
                  )
                : member,
          )
          .toList();
      return circle.copyWith(members: members);
    }).toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteCircle>>> transferOrganiser({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  }) async => RepositoryResult.data(
    circles.map((circle) {
      if (circle.id != circleId) return circle;
      final currentLeads = circle.members
          .where((member) => member.role == CircleMemberRole.primaryDriver)
          .map((member) => member.profileId)
          .toList();
      final currentLead = currentLeads.isEmpty ? null : currentLeads.first;
      final members = circle.members
          .map((member) {
            if (member.profileId == profileId) {
              return CircleMember(
                profileId: member.profileId,
                role: CircleMemberRole.primaryDriver,
                status: member.status,
              );
            }
            if (currentLead != null && member.profileId == currentLead) {
              return CircleMember(
                profileId: member.profileId,
                role: CircleMemberRole.passenger,
                status: member.status,
              );
            }
            return member;
          })
          .toList();
      return circle.copyWith(members: members);
    }).toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteCircle>>> applyCostShare({
    required List<CommuteCircle> circles,
    required String circleId,
    String corridorBand = 'medium',
    bool clear = false,
    String? idempotencyKey,
  }) async => RepositoryResult.data(
    circles
        .map(
          (circle) {
            if (circle.id != circleId) return circle;
            if (clear) {
              return circle.copyWith(clearCostShare: true);
            }
            return circle.copyWith(
              costShareAgreement:
                  'Optional fuel and running-cost share between colleagues. Not a taxi fare and not driver earnings.',
              costShareAmountPence: switch (corridorBand) {
                'short' => 150,
                'long' => 400,
                _ => 250,
              },
              corridorBand: corridorBand,
            );
          },
        )
        .toList(),
  );
}

class MockJourneyRepository implements JourneyRepository {
  @override
  Future<RepositoryResult<List<JourneyOccurrence>>> getJourneys() async =>
      RepositoryResult.data(MockData.journeys());

  @override
  Future<RepositoryResult<List<RecentJourneySummary>>> getRecentJourneys({
    int limit = 10,
  }) async {
    final page = await getRecentJourneyPage(limit: limit);
    return RepositoryResult.data(page.value?.journeys ?? const []);
  }

  @override
  Future<RepositoryResult<RecentJourneyPage>> getRecentJourneyPage({
    int limit = 10,
    int offset = 0,
    String? cursor,
    String state = 'all',
    String? circleId,
    String? from,
    String? to,
  }) async {
    final normalisedState = state.trim().toLowerCase();
    final requestedCircleId = circleId?.trim();
    final fromDay = _parseHistoryDay(from);
    final toDay = _parseHistoryDay(to);
    final all = MockData.journeys()
        .where((journey) {
          if (requestedCircleId != null &&
              requestedCircleId.isNotEmpty &&
              journey.circleId != requestedCircleId) {
            return false;
          }
          if (fromDay != null || toDay != null) {
            final scheduled = DateTime.utc(
              journey.date.toUtc().year,
              journey.date.toUtc().month,
              journey.date.toUtc().day,
            );
            if (fromDay != null && scheduled.isBefore(fromDay)) return false;
            if (toDay != null && scheduled.isAfter(toDay)) return false;
          }
          if (normalisedState == 'completed') {
            return journey.status == JourneyStatus.completed;
          }
          if (normalisedState == 'archived') {
            return journey.status == JourneyStatus.archived;
          }
          return journey.status == JourneyStatus.completed ||
              journey.status == JourneyStatus.archived;
        })
        .map(
          (journey) => RecentJourneySummary(
            id: journey.id,
            scheduledFor: journey.date,
            state: journey.status.name,
            driverMarkedCompleteAt: journey.tripCard?.journeyCompletedAt,
            circleId: journey.circleId,
            circleName: 'Demo Circle',
            worksiteName: journey.tripCard?.worksiteName,
            workplaceName: journey.tripCard?.workplaceName,
            meetingPointLabel: journey.tripCard?.meetingPointLabel,
          ),
        )
        .toList();
    var start = offset;
    final cursorId = cursor?.trim();
    if (cursorId != null && cursorId.isNotEmpty) {
      final cursorIndex = all.indexWhere((journey) => journey.id == cursorId);
      start = cursorIndex >= 0 ? cursorIndex + 1 : all.length;
    }
    final slice = all.skip(start).take(limit + 1).toList();
    final hasMore = slice.length > limit;
    final journeys = hasMore ? slice.take(limit).toList() : slice;
    return RepositoryResult.data(
      RecentJourneyPage(
        journeys: journeys,
        limit: limit,
        offset: cursorId != null && cursorId.isNotEmpty ? 0 : offset,
        cursor: cursorId != null && cursorId.isNotEmpty ? cursorId : null,
        hasMore: hasMore,
        nextOffset: hasMore && (cursorId == null || cursorId.isEmpty)
            ? offset + limit
            : null,
        nextCursor: hasMore && journeys.isNotEmpty ? journeys.last.id : null,
        state: normalisedState == 'completed' || normalisedState == 'archived'
            ? normalisedState
            : 'all',
        circleId: requestedCircleId != null && requestedCircleId.isNotEmpty
            ? requestedCircleId
            : null,
        from: fromDay?.toIso8601String().substring(0, 10),
        to: toDay?.toIso8601String().substring(0, 10),
      ),
    );
  }

  DateTime? _parseHistoryDay(String? raw) {
    final trimmed = raw?.trim();
    if (trimmed == null || trimmed.isEmpty) return null;
    final parsed = DateTime.tryParse(trimmed);
    if (parsed == null) return null;
    final utc = parsed.toUtc();
    return DateTime.utc(utc.year, utc.month, utc.day);
  }

  @override
  Future<RepositoryResult<JourneyOccurrence>> getJourneyById(
    String journeyId,
  ) async {
    for (final journey in MockData.journeys()) {
      if (journey.id == journeyId) {
        return RepositoryResult.data(journey);
      }
    }
    return const RepositoryResult.failure('Journey not found');
  }

  @override
  Future<RepositoryResult<void>> confirmAttendance({
    required String journeyId,
    required JourneyAttendanceStatus status,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> cancelJourney({
    required String journeyId,
    required String reason,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> selectBackup({
    required String journeyId,
    required String driverProfileId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> acknowledgeMeetingPoint({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearAcknowledgeMeetingPoint({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markWaitingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearWaitingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markSpottedVehicle({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearSpottedVehicle({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markWalkingToPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearWalkingToPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markBoarded({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markPassengerArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearPassengerArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearBoarded({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markDriverEnRoute({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearDriverEnRoute({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> refreshProgressSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> refreshReadinessSignal({
    required String journeyId,
    String? signalKey,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> refreshDelaySignal({
    required String journeyId,
    required String role,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> refreshSkipSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> refreshAckSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> refreshThanksSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> refreshFeedbackSignal({
    required String journeyId,
    String? aboutProfileId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markDriverDelayed({
    required String journeyId,
    required int minutes,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearDriverDelayed({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markPassengerDelayed({
    required String journeyId,
    required int minutes,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearPassengerDelayed({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> skipToday({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearSkipToday({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markDriverArrivedAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearDriverArrivedAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markDriverLookingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearDriverLookingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markDriverLastCall({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markDriverReadyToBoard({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearDriverReadyToBoard({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearDriverLastCall({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markJourneyUnderway({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearJourneyUnderway({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> markJourneyComplete({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearJourneyComplete({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> thankDriver({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearThanks({
    required String journeyId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> clearFeedback({
    required String journeyId,
    String? aboutProfileId,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);

  @override
  Future<RepositoryResult<void>> submitCommuteFeedback({
    required String journeyId,
    required String aboutProfileId,
    required List<String> tags,
    String? idempotencyKey,
  }) async =>
      const RepositoryResult.data(null);
}

class MockReliabilityRepository implements ReliabilityRepository {
  @override
  Future<RepositoryResult<CommuteReliabilityProfile>> getForProfile(
    String id,
  ) async => RepositoryResult.data(MockData.reliabilityFor(id));
}

class MockWorkplaceVerificationRepository
    implements WorkplaceVerificationRepository {
  @override
  Future<RepositoryResult<WorkplaceVerificationSession>> start({
    required String workplaceId,
    required String worksiteId,
    required String email,
  }) async {
    final workplace = MockData.workplaces
        .where((item) => item.id == workplaceId)
        .firstOrNull;
    if (workplace == null ||
        !workplace.worksites.any((site) => site.id == worksiteId)) {
      return const RepositoryResult.failure('Choose an approved worksite.');
    }
    if (!email.contains('@') || !email.contains('.')) {
      return const RepositoryResult.failure(
        'Enter a valid work email address.',
      );
    }
    return RepositoryResult.data(
      WorkplaceVerificationSession(
        id: 'verify-${DateTime.now().microsecondsSinceEpoch}',
        workplaceId: workplaceId,
        worksiteId: worksiteId,
        email: email,
        status: WorkplaceVerificationStatus.codeSent,
        createdAt: DateTime.now(),
        expiresAt: DateTime.now().add(const Duration(minutes: 15)),
        mockCode: AppConstants.mockCode,
      ),
    );
  }

  @override
  Future<RepositoryResult<bool>> verify({
    required String workplaceId,
    required String worksiteId,
    required String email,
    required String code,
  }) async {
    final session = await start(
      workplaceId: workplaceId,
      worksiteId: worksiteId,
      email: email,
    );
    if (session.hasError) {
      return RepositoryResult.failure(session.errorMessage);
    }
    return RepositoryResult.data(code == AppConstants.mockCode);
  }
}

class MockCommuteRequestRepository implements CommuteRequestRepository {
  @override
  Future<RepositoryResult<List<CommuteRequest>>> getRequests() async =>
      RepositoryResult.data(MockData.commuteRequests());
}

class MockMessagingRepository implements MessagingRepository {
  @override
  Future<RepositoryResult<MessageThread>> getOrCreateCircleThread({
    required List<MessageThread> threads,
    required CommuteCircle circle,
    required String requesterProfileId,
  }) async {
    final isMember = circle.members.any(
      (member) =>
          member.profileId == requesterProfileId &&
          member.status == CircleParticipationStatus.active,
    );
    if (!isMember) {
      return const RepositoryResult.failure(
        'Secure messaging is available after circle membership is accepted.',
      );
    }
    final existing = threads
        .where(
          (thread) =>
              thread.type == MessageThreadType.commuteCircle &&
              thread.contextId == circle.id,
        )
        .firstOrNull;
    if (existing != null) return RepositoryResult.data(existing);
    return RepositoryResult.data(
      MessageThread(
        id: 'thread-${circle.id}',
        type: MessageThreadType.commuteCircle,
        contextId: circle.id,
        participantProfileIds: circle.members
            .map((member) => member.profileId)
            .toList(),
        messages: [
          CommuteMessage(
            id: 'message-${DateTime.now().microsecondsSinceEpoch}',
            threadId: 'thread-${circle.id}',
            senderProfileId: 'system',
            body:
                'Secure circle messaging is enabled for accepted members. It is asynchronous in this prototype and not real-time chat.',
            sentAt: DateTime.now(),
          ),
        ],
        createdAt: DateTime.now(),
      ),
    );
  }

  @override
  Future<RepositoryResult<MessageThread>> sendMessage({
    required MessageThread thread,
    required String senderProfileId,
    required String body,
    String? idempotencyKey,
  }) async {
    final trimmed = body.trim();
    if (!thread.canAccess(senderProfileId)) {
      return const RepositoryResult.failure(
        'You do not have access to this message thread.',
      );
    }
    if (trimmed.isEmpty) {
      return const RepositoryResult.failure('Enter a message before sending.');
    }
    if (trimmed.length > 500) {
      return const RepositoryResult.failure(
        'Keep prototype messages under 500 characters.',
      );
    }
    final lowered = trimmed.toLowerCase();
    final flagged =
        lowered.contains('home address') ||
        lowered.contains('phone number') ||
        lowered.contains('cash');
    final message = CommuteMessage(
      id: 'message-${DateTime.now().microsecondsSinceEpoch}',
      threadId: thread.id,
      senderProfileId: senderProfileId,
      body: trimmed,
      sentAt: DateTime.now(),
      deliveryState: flagged
          ? MessageDeliveryState.flagged
          : MessageDeliveryState.stored,
    );
    return RepositoryResult.data(
      thread.copyWith(messages: [...thread.messages, message]),
    );
  }

  @override
  Future<RepositoryResult<MessageModerationReport>> reportMessage({
    required MessageThread thread,
    required CommuteMessage message,
    required String reporterProfileId,
    required String reason,
  }) async {
    if (!thread.canAccess(reporterProfileId)) {
      return const RepositoryResult.failure(
        'You do not have access to this message thread.',
      );
    }
    return RepositoryResult.data(
      MessageModerationReport(
        id: 'report-${DateTime.now().microsecondsSinceEpoch}',
        threadId: thread.id,
        messageId: message.id,
        reporterProfileId: reporterProfileId,
        reason: reason.trim().isEmpty ? 'No reason supplied' : reason.trim(),
        createdAt: DateTime.now(),
      ),
    );
  }
}

class MockNotificationRepository implements NotificationRepository {
  @override
  Future<RepositoryResult<CommuteNotification>> create({
    required CommuteNotificationType type,
    required String title,
    required String body,
    required CommuteNotificationPriority priority,
    String? contextRoute,
  }) async => RepositoryResult.data(
    CommuteNotification(
      id: 'notification-${DateTime.now().microsecondsSinceEpoch}',
      type: type,
      title: title,
      body: body,
      createdAt: DateTime.now(),
      contextRoute: contextRoute,
      priority: priority,
    ),
  );

  @override
  Future<RepositoryResult<List<CommuteNotification>>> markRead({
    required List<CommuteNotification> notifications,
    required String notificationId,
  }) async => RepositoryResult.data(
    notifications
        .map(
          (notification) => notification.id == notificationId
              ? notification.copyWith(read: true)
              : notification,
        )
        .toList(),
  );

  @override
  Future<RepositoryResult<List<CommuteNotification>>> markAllRead({
    required List<CommuteNotification> notifications,
  }) async => RepositoryResult.data(
    notifications
        .map((notification) => notification.copyWith(read: true))
        .toList(),
  );
}
