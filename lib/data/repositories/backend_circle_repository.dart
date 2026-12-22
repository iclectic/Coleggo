import 'package:dio/dio.dart';

import '../../core/utils/formatters.dart';
import '../models/commute.dart';
import '../models/commute_circle.dart';
import '../models/commute_request.dart';
import '../models/commuter_profile.dart';
import '../models/shift_pattern.dart';
import '../services/backend_api_client.dart';
import 'backend_request_repository.dart';
import 'repository_interfaces.dart';

class BackendCommuteCircleRepository implements CommuteCircleRepository {
  BackendCommuteCircleRepository(this._client);
  final BackendApiClient _client;

  @override
  Future<RepositoryResult<List<CommuteCircle>>> getCircles() async {
    try {
      final response = await _client.get<Map<String, dynamic>>('/circles');
      final circles = (response.data!['circles'] as List<dynamic>)
          .cast<Map<String, dynamic>>()
          .map(_mapCircle)
          .toList();
      return RepositoryResult.data(circles);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<CommuteCircle>> getCircle(String id) async {
    try {
      final response = await _client.get<Map<String, dynamic>>('/circles/$id');
      return RepositoryResult.data(_mapCircle(response.data!));
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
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
    try {
      final response = await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/join',
        data: {
          'message':
              'I would like to join this circle for my regular work commute.',
        },
        idempotencyKey: 'join-$circleId-$requesterProfileId',
      );
      final request = _mapRequest(response.data!['request'] as Map<String, dynamic>);
      return RepositoryResult.data(request);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> applyMembershipDecision({
    required List<CommuteCircle> circles,
    required CommuteRequest request,
    required CommuteRequestStatus status,
  }) async {
    if (request.circleId == null) return RepositoryResult.data(circles);
    try {
      if (status == CommuteRequestStatus.cancelled) {
        await _client.post<Map<String, dynamic>>(
          '/requests/${request.id}/cancel',
          idempotencyKey: 'request-cancel-${request.id}',
        );
        return RepositoryResult.data(circles);
      }
      final endpoint =
          status == CommuteRequestStatus.accepted ? 'accept' : 'decline';
      await _client.post<Map<String, dynamic>>(
        '/circles/${request.circleId}/$endpoint',
        data: {'requestId': request.id},
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
    // Refresh circle membership from server.
    final result = await getCircle(request.circleId!);
    if (result.hasError || result.value == null) return RepositoryResult.data(circles);
    return RepositoryResult.data(
      circles.map((c) => c.id == request.circleId ? result.value! : c).toList(),
    );
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> pauseParticipation({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
    required bool paused,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/pause-participation',
        data: {'paused': paused},
        idempotencyKey: 'pause-$circleId-$profileId-$paused',
      );
      final refreshed = await getCircles();
      if (refreshed.hasError || refreshed.value == null) {
        return RepositoryResult.data(circles);
      }
      return refreshed;
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> leaveCircle({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/leave',
        idempotencyKey: 'leave-$circleId-$profileId',
      );
      final refreshed = await getCircles();
      if (refreshed.hasError || refreshed.value == null) {
        return RepositoryResult.data(
          circles.where((circle) => circle.id != circleId).toList(),
        );
      }
      return refreshed;
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> pauseCircle({
    required List<CommuteCircle> circles,
    required String circleId,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/pause',
        idempotencyKey: 'circle-pause-$circleId',
      );
      return await getCircles();
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> resumeCircle({
    required List<CommuteCircle> circles,
    required String circleId,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/resume',
        idempotencyKey: 'circle-resume-$circleId',
      );
      return await getCircles();
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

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
  }) async {
    try {
      await _client.patch<Map<String, dynamic>>(
        '/circles/$circleId',
        data: {
          if (seats != null) 'seats': seats,
          if (days != null) 'days': days,
          if (meetingPointLabel != null) 'meetingPointLabel': meetingPointLabel,
          if (meetingPlaceId != null) 'meetingPlaceId': meetingPlaceId,
          if (clearPickupRecognitionNote)
            'pickupRecognitionNote': null
          else if (pickupRecognitionNote != null)
            'pickupRecognitionNote': pickupRecognitionNote,
          if (departureWindow != null) 'departureWindow': departureWindow,
          if (clearReturnRide)
            'returnDepartureWindow': null
          else if (returnDepartureWindow != null)
            'returnDepartureWindow': returnDepartureWindow,
          if (costShareAgreement != null)
            'costShareAgreement': costShareAgreement,
          if (costShareAmountPence != null)
            'costShareAmountPence': costShareAmountPence,
        },
        idempotencyKey: idempotencyKey ??
            'circle-patch-$circleId-${DateTime.now().millisecondsSinceEpoch}',
      );
      return await getCircles();
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> nominateBackupDriver({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/backup-driver',
        data: {'profileId': profileId},
        idempotencyKey: 'circle-backup-$circleId-$profileId',
      );
      return await getCircles();
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> transferOrganiser({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/transfer-organiser',
        data: {'profileId': profileId},
        idempotencyKey: 'circle-transfer-$circleId-$profileId',
      );
      return await getCircles();
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  Future<RepositoryResult<Map<String, dynamic>>> costShareSuggestion(
    String circleId, {
    String band = 'medium',
  }) async {
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/circles/$circleId/cost-share-suggestion',
        queryParameters: {'band': band},
      );
      return RepositoryResult.data(
        (response.data?['suggestion'] as Map<String, dynamic>?) ?? const {},
      );
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<CommuteCircle>>> applyCostShare({
    required List<CommuteCircle> circles,
    required String circleId,
    String corridorBand = 'medium',
    bool clear = false,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/circles/$circleId/cost-share/apply',
        data: {
          if (!clear) 'corridorBand': corridorBand,
          if (clear) 'clear': true,
        },
        idempotencyKey: idempotencyKey ??
            'cost-share-$circleId-${clear ? 'clear' : corridorBand}-${DateTime.now().millisecondsSinceEpoch}',
      );
      return await getCircles();
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  CommuteCircle _mapCircle(Map<String, dynamic> json) {
    final members = (json['members'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>()
        .map(_mapMember)
        .toList();
    final stateName = json['state'] as String? ?? 'active';
    final shift = _shiftFor(json['shiftLabel'] as String? ?? 'standardOffice');
    final parsedWindow = parseDepartureWindow(
      json['departureWindow'] as String?,
    );
    final parsedReturn = parseDepartureWindow(
      json['returnDepartureWindow'] as String?,
    );
    return CommuteCircle(
      id: json['id'] as String,
      name: json['name'] as String,
      workplaceId: '',
      worksiteId: (json['worksiteId'] as String?) ?? '',
      state: CommuteCircleState.values.byName(stateName),
      members: members,
      days: (json['days'] as List<dynamic>? ?? const []).cast<int>().toSet(),
      departureWindowStartMinutes:
          parsedWindow?.start ?? shift.departureWindowStartMinutes,
      departureWindowEndMinutes:
          parsedWindow?.end ?? shift.departureWindowEndMinutes,
      returnDepartureWindowStartMinutes: parsedReturn?.start,
      returnDepartureWindowEndMinutes: parsedReturn?.end,
      arrivalTargetMinutes: (json['arrivalTargetMinutes'] as int?) ?? shift.endMinutes,
      meetingPointArea: json['meetingPointLabel'] as String? ??
          json['meetingPointArea'] as String? ??
          'Public meeting point',
      meetingPlaceId: json['meetingPlaceId'] as String?,
      meetingPlaceApproxLatitude:
          (json['meetingPlaceApproxLatitude'] as num?)?.toDouble(),
      meetingPlaceApproxLongitude:
          (json['meetingPlaceApproxLongitude'] as num?)?.toDouble(),
      pickupRecognitionNote: json['pickupRecognitionNote'] as String?,
      availableSeats: (json['seats'] as int?) ?? 0,
      rules: const [],
      shiftPattern: shift,
      activity: const [],
      reliabilitySummaries: const [],
      costShareAgreement: json['costShareAgreement'] as String?,
      costShareAmountPence: json['costShareAmountPence'] as int?,
      corridorBand: json['corridorBand'] as String?,
      pickupStops: (json['pickupStops'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(CirclePickupStop.fromJson)
          .toList(),
    );
  }

  CircleMember _mapMember(Map<String, dynamic> json) => CircleMember(
        profileId: json['id'] as String,
        role: _mapMemberRole(json['role'] as String? ?? 'passenger'),
        status: json['paused'] == true
            ? CircleParticipationStatus.paused
            : CircleParticipationStatus.active,
        pickupStopId: json['pickupStopId'] as String?,
      );

  CircleMemberRole _mapMemberRole(String role) => switch (role) {
        'organiser' || 'driver' || 'primaryDriver' =>
          CircleMemberRole.primaryDriver,
        'backupDriver' => CircleMemberRole.backupDriver,
        _ => CircleMemberRole.passenger,
      };

  CommuteRequest _mapRequest(Map<String, dynamic> json) =>
      mapBackendCommuteRequest(json);

  ShiftPattern _shiftFor(String label) => switch (label.toLowerCase()) {
        'early' => ShiftPattern.early,
        'late' => ShiftPattern.late,
        'night' => ShiftPattern.night,
        _ => ShiftPattern.standardOffice,
      };
}
