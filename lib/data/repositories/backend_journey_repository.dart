import 'package:dio/dio.dart';

import '../models/cancellation_record.dart';
import '../models/journey.dart';
import '../models/recent_journey.dart';
import '../models/recent_journey_page.dart';
import '../services/backend_api_client.dart';
import 'repository_interfaces.dart';

class BackendJourneyRepository implements JourneyRepository {
  BackendJourneyRepository(this._client);
  final BackendApiClient _client;

  @override
  Future<RepositoryResult<List<JourneyOccurrence>>> getJourneys() async {
    try {
      final response = await _client.get<Map<String, dynamic>>('/journeys/next');
      final data = response.data!;
      final listed = data['journeys'] as List<dynamic>?;
      if (listed != null) {
        return RepositoryResult.data(
          listed
              .whereType<Map<String, dynamic>>()
              .map(_mapJourney)
              .toList(),
        );
      }
      final journey = data['journey'] as Map<String, dynamic>?;
      if (journey == null) return const RepositoryResult.data([]);
      return RepositoryResult.data([_mapJourney(journey)]);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<List<RecentJourneySummary>>> getRecentJourneys({
    int limit = 10,
  }) async {
    final page = await getRecentJourneyPage(limit: limit);
    if (page.hasError || page.value == null) {
      return RepositoryResult.failure(
        page.errorMessage ?? 'Could not load recent journeys',
      );
    }
    return RepositoryResult.data(page.value!.journeys);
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
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/journeys/recent',
        queryParameters: {
          'limit': limit,
          'state': state,
          if (circleId != null && circleId.trim().isNotEmpty)
            'circleId': circleId.trim(),
          if (from != null && from.trim().isNotEmpty) 'from': from.trim(),
          if (to != null && to.trim().isNotEmpty) 'to': to.trim(),
          if (cursor != null && cursor.trim().isNotEmpty)
            'cursor': cursor.trim()
          else
            'offset': offset,
        },
      );
      final data = response.data;
      if (data == null) {
        return const RepositoryResult.failure('Journey history was empty');
      }
      return RepositoryResult.data(RecentJourneyPage.fromJson(data));
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<JourneyOccurrence>> getJourneyById(
    String journeyId,
  ) async {
    try {
      final response = await _client.get<Map<String, dynamic>>(
        '/journeys/$journeyId',
      );
      final journey = response.data?['journey'] as Map<String, dynamic>?;
      if (journey == null) {
        return const RepositoryResult.failure('Journey not found');
      }
      return RepositoryResult.data(_mapJourney(journey));
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> confirmAttendance({
    required String journeyId,
    required JourneyAttendanceStatus status,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/confirm',
        data: {'status': _apiAttendanceStatus(status)},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> cancelJourney({
    required String journeyId,
    required String reason,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/cancel',
        data: {'reason': reason},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> selectBackup({
    required String journeyId,
    required String driverProfileId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/backup',
        data: {'driverProfileId': driverProfileId},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> acknowledgeMeetingPoint({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/acknowledge-meeting-point',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearAcknowledgeMeetingPoint({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-acknowledge-meeting-point',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markWaitingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/waiting-at-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearWaitingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-waiting-at-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markSpottedVehicle({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/spotted-vehicle',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearSpottedVehicle({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-spotted-vehicle',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markWalkingToPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/walking-to-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearWalkingToPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-walking-to-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markBoarded({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/boarded',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markPassengerArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/passenger-arrive-at-worksite',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearPassengerArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-passenger-arrive-at-worksite',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearBoarded({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-boarded',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markDriverEnRoute({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/depart-for-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearDriverEnRoute({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-depart-for-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> refreshProgressSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/refresh-progress-signal',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> refreshReadinessSignal({
    required String journeyId,
    String? signalKey,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/refresh-readiness-signal',
        data: <String, dynamic>{
          if (signalKey != null && signalKey.isNotEmpty) 'signalKey': signalKey,
        },
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> refreshDelaySignal({
    required String journeyId,
    required String role,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/refresh-delay-signal',
        data: <String, dynamic>{'role': role},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> refreshSkipSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/refresh-skip-signal',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> refreshAckSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/refresh-ack-signal',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> refreshThanksSignal({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/refresh-thanks-signal',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> refreshFeedbackSignal({
    required String journeyId,
    String? aboutProfileId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/refresh-feedback-signal',
        data: <String, dynamic>{
          if (aboutProfileId != null && aboutProfileId.isNotEmpty)
            'aboutProfileId': aboutProfileId,
        },
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markDriverDelayed({
    required String journeyId,
    required int minutes,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/driver-delayed',
        data: <String, dynamic>{'minutes': minutes},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearDriverDelayed({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-driver-delay',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markPassengerDelayed({
    required String journeyId,
    required int minutes,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/passenger-delayed',
        data: <String, dynamic>{'minutes': minutes},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearPassengerDelayed({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-passenger-delay',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> skipToday({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/skip-today',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearSkipToday({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-skip-today',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markDriverArrivedAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/arrive-at-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearDriverArrivedAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-arrive-at-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markDriverLookingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/looking-at-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearDriverLookingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-looking-at-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markDriverLastCall({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/last-call-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markDriverReadyToBoard({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/ready-to-board',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearDriverReadyToBoard({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-ready-to-board',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearDriverLastCall({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-last-call-pickup',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markJourneyUnderway({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/underway-to-worksite',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearJourneyUnderway({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-underway-to-worksite',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/arrive-at-worksite',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-arrive-at-worksite',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> thankDriver({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/thanks',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearThanks({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-thanks',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearFeedback({
    required String journeyId,
    String? aboutProfileId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-feedback',
        data: <String, dynamic>{
          if (aboutProfileId != null && aboutProfileId.isNotEmpty)
            'aboutProfileId': aboutProfileId,
        },
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> markJourneyComplete({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/complete',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> clearJourneyComplete({
    required String journeyId,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/clear-complete',
        data: const <String, dynamic>{},
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  @override
  Future<RepositoryResult<void>> submitCommuteFeedback({
    required String journeyId,
    required String aboutProfileId,
    required List<String> tags,
    String? idempotencyKey,
  }) async {
    try {
      await _client.post<Map<String, dynamic>>(
        '/journeys/$journeyId/feedback',
        data: <String, dynamic>{
          'aboutProfileId': aboutProfileId,
          'tags': tags,
        },
        idempotencyKey: idempotencyKey,
      );
      return const RepositoryResult.data(null);
    } on DioException catch (e) {
      return RepositoryResult.failure(handleDioError(e));
    }
  }

  String _apiAttendanceStatus(JourneyAttendanceStatus status) => switch (status) {
        JourneyAttendanceStatus.confirmed => 'travelling',
        JourneyAttendanceStatus.notTravelling => 'notTravelling',
        JourneyAttendanceStatus.undecided => 'unsure',
      };

  JourneyOccurrence _mapJourney(Map<String, dynamic> json) {
    final members = (json['members'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    final memberIds = members.map((m) => m['id'] as String).toList();
    final attendance = members.map(_mapAttendance).toList();
    final cancellations = (json['cancellations'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>()
        .map(_mapCancellation)
        .toList();
    final stateName = json['state'] as String? ?? 'scheduled';
    final scheduledFor = DateTime.tryParse(json['scheduledFor'] as String? ?? '') ?? DateTime.now();
    final tripCardJson = json['tripCard'] as Map<String, dynamic>?;
    final tripCard = tripCardJson == null ? null : JourneyTripCard.fromJson(tripCardJson);
    return JourneyOccurrence(
      id: json['id'] as String,
      circleId: json['circleId'] as String,
      date: scheduledFor,
      departureWindowStartMinutes:
          tripCardJson?['departureWindowStartMinutes'] as int? ?? 0,
      departureWindowEndMinutes:
          tripCardJson?['departureWindowEndMinutes'] as int? ?? 0,
      arrivalTargetMinutes:
          tripCardJson?['plannedWorksiteArrivalMinutes'] as int? ?? 0,
      worksiteId: '',
      status: JourneyStatus.values.byName(stateName),
      memberIds: memberIds,
      attendance: attendance,
      backupPlan: JourneyBackupPlan(primaryDriverId: memberIds.isEmpty ? '' : memberIds.first),
      cancellation: cancellations.isEmpty ? null : cancellations.first,
      tripCard: tripCard,
      direction: json['direction'] as String? ?? 'outbound',
    );
  }

  JourneyAttendance _mapAttendance(Map<String, dynamic> json) {
    final statusName = json['status'] as String? ?? 'unsure';
    return JourneyAttendance(
      profileId: json['id'] as String,
      status: _attendanceStatus(statusName),
      updatedAt: DateTime.now(),
    );
  }

  JourneyAttendanceStatus _attendanceStatus(String status) => switch (status) {
        'travelling' => JourneyAttendanceStatus.confirmed,
        'notTravelling' => JourneyAttendanceStatus.notTravelling,
        _ => JourneyAttendanceStatus.undecided,
      };

  CancellationRecord _mapCancellation(Map<String, dynamic> json) => CancellationRecord(
        id: json['id'] as String,
        journeyId: '',
        cancelledByProfileId: '',
        actor: CancellationActor.driver,
        cancelledAt: DateTime.now(),
        affectedProfileIds: const [],
        reason: json['reason'] as String?,
      );
}
