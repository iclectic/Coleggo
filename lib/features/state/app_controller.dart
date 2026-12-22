import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/utils/formatters.dart';
import '../../data/mock/mock_data.dart';
import '../../data/models/app_state.dart';
import '../../data/models/cancellation_record.dart';
import '../../data/models/commute.dart';
import '../../data/models/commute_circle.dart';
import '../../data/models/commute_request.dart';
import '../../data/models/commuter_profile.dart';
import '../../data/models/journey.dart';
import '../../data/models/meeting_place.dart';
import '../../data/models/notification_record.dart';
import '../../data/models/recent_journey_page.dart';
import '../../data/models/ride_request.dart';
import '../../data/models/location_share_pin.dart';
import '../../data/models/seat_board_ride.dart';
import '../../data/models/world_city.dart';
import '../../data/repositories/backend_domain_repositories.dart';
import '../../data/repositories/repository_interfaces.dart';
import '../../data/services/backend_api_client.dart';
import '../../data/services/client_telemetry_service.dart';
import '../../data/services/device_location_service.dart';
import '../../data/services/map_camera_prefs.dart';
import '../../data/services/offline_outbox_service.dart';
import '../journeys/seat_board.dart';
import 'providers.dart';

enum SocialSignInResult { success, needsLink, failed }

class AppController extends Notifier<AppState> {
  bool _telemetryHooksInstalled = false;
  Timer? _outboxRetryTimer;
  String? _lastOutboxError;

  @override
  AppState build() {
    ref.onDispose(() {
      _outboxRetryTimer?.cancel();
    });
    Future<void>.microtask(_restore);
    return const AppState(isLoading: true);
  }

  void installClientTelemetryHooks() {
    if (_telemetryHooksInstalled || !ref.read(backendModeEnabledProvider)) {
      return;
    }
    _telemetryHooksInstalled = true;
    final previous = FlutterError.onError;
    FlutterError.onError = (details) {
      previous?.call(details);
      unawaited(
        ref
            .read(clientTelemetryServiceProvider)
            .report(
              kind: 'error',
              message: details.exceptionAsString(),
              stack: details.stack?.toString(),
              platform: defaultTargetPlatform.name,
              appVersion: 'flutter-pilot',
              metadata: {'library': details.library},
            ),
      );
    };
    PlatformDispatcher.instance.onError = (error, stack) {
      unawaited(
        ref
            .read(clientTelemetryServiceProvider)
            .report(
              kind: 'crash',
              message: error.toString(),
              stack: stack.toString(),
              platform: defaultTargetPlatform.name,
              appVersion: 'flutter-pilot',
            ),
      );
      return false;
    };
  }

  Future<Map<String, dynamic>?> loadModerationReports({
    String status = 'submitted',
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/moderation/reports?status=$status');
      return response.data;
    } on Object {
      return null;
    }
  }

  /// Returns null on success, otherwise a short British English error for the snackbar.
  Future<String?> reviewModerationReport({
    required String reportId,
    required String status,
    String? note,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) {
      return 'Backend mode is required for moderation review.';
    }
    try {
      await ref
          .read(backendApiClientProvider)
          .patch<Map<String, dynamic>>(
            '/moderation/reports/$reportId',
            data: {'status': status, if (note != null) 'note': note},
            idempotencyKey:
                'moderation-$reportId-$status-${DateTime.now().millisecondsSinceEpoch}',
          );
      return null;
    } on DioException catch (error) {
      final payload = error.response?.data;
      if (payload is Map && payload['error'] is String) {
        return payload['error'] as String;
      }
      if (error.response?.statusCode == 409) {
        return 'That status change is not allowed for this report.';
      }
      return 'Report could not be updated.';
    } on Object {
      return 'Report could not be updated.';
    }
  }

  Future<JourneyOccurrence?> loadJourneyDetail(String journeyId) async {
    final result =
        await ref.read(journeyRepositoryProvider).getJourneyById(journeyId);
    if (result.hasError || result.value == null) {
      return null;
    }
    return result.value;
  }

  Future<RecentJourneyPage?> loadRecentJourneyPage({
    int limit = 10,
    int offset = 0,
    String? cursor,
    String state = 'all',
    String? circleId,
    String? from,
    String? to,
  }) async {
    final result = await ref.read(journeyRepositoryProvider).getRecentJourneyPage(
          limit: limit,
          offset: offset,
          cursor: cursor,
          state: state,
          circleId: circleId,
          from: from,
          to: to,
        );
    if (result.hasError || result.value == null) {
      return null;
    }
    return result.value;
  }

  Future<Map<String, dynamic>?> loadAttendanceSummary(String circleId) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/circles/$circleId/attendance-summary');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> loadIncidentReports({
    String status = 'submitted',
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/incidents?status=$status');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<bool> updateIncidentReport({
    required String incidentId,
    required String status,
    String? note,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    try {
      await ref
          .read(backendApiClientProvider)
          .patch<Map<String, dynamic>>(
            '/incidents/$incidentId',
            data: {'status': status, if (note != null) 'note': note},
            idempotencyKey:
                'incident-update-$incidentId-$status-${DateTime.now().millisecondsSinceEpoch}',
          );
      return true;
    } on Object {
      return false;
    }
  }

  Future<List<Map<String, dynamic>>> loadTelemetryEvents() async {
    if (!ref.read(backendModeEnabledProvider)) return const [];
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/telemetry/events');
      return (response.data?['events'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
    } on Object {
      return const [];
    }
  }

  Future<Map<String, dynamic>?> loadTelemetryTraces() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/telemetry/traces');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> loadAttestationPolicy() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/telemetry/attestation');
      return response.data;
    } on Object {
      return null;
    }
  }

  MockAttestationMode currentMockAttestationMode() =>
      ref.read(clientTelemetryServiceProvider).attestationMode;

  Future<void> setMockAttestationMode(MockAttestationMode mode) async {
    await ref.read(clientTelemetryServiceProvider).setAttestationMode(mode);
  }

  Future<bool> sendDiagnosticReport({String? note}) async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    try {
      return await ref
          .read(clientTelemetryServiceProvider)
          .report(
            kind: 'diagnostic',
            message: note?.trim().isNotEmpty == true
                ? note!.trim()
                : 'Manual diagnostic report from settings',
            platform: defaultTargetPlatform.name,
            appVersion: 'flutter-pilot',
            metadata: {
              'onboardingComplete': state.onboardingComplete,
              'circleCount': state.circles.length,
              'journeyCount': state.journeys.length,
              'mockAttestation': ref
                  .read(clientTelemetryServiceProvider)
                  .attestationMode
                  .name,
            },
          );
    } on Object {
      return false;
    }
  }

  Future<void> _restore() async {
    final restored = await ref.read(commuteRepositoryProvider).loadState();
    var next = restored.copyWith(isLoading: false);
    if (ref.read(backendModeEnabledProvider)) {
      // Workplace directory is public; warm the cache before search screens open.
      await loadWorkplaces();
      if (next.profile != null && next.commute != null) {
        final token = await ref.read(tokenStorageServiceProvider).readToken();
        if (token != null && token.isNotEmpty) {
          final result = await ref
              .read(authRepositoryProvider)
              .migrateLocalState(next);
          if (result.hasError || result.value == null) {
            next = next.copyWith(
              errorMessage:
                  result.errorMessage ??
                  'Your local commute data could not be moved to the server.',
            );
          } else {
            await flushOfflineOutbox();
            await _registerMockPushDevice();
            next = await _syncServerNotifications(next);
          }
        }
      }
    }
    state = next;
  }

  static const _mockPushTokenKey = 'coleggo_mock_push_token';

  Future<void> _registerMockPushDevice() async {
    try {
      final prefs = ref.read(sharedPreferencesProvider);
      var token = prefs.getString(_mockPushTokenKey);
      if (token == null || token.length < 8) {
        token = 'flutter-mock-${DateTime.now().millisecondsSinceEpoch}';
        await prefs.setString(_mockPushTokenKey, token);
      }
      await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/push/devices',
            data: {'token': token, 'platform': 'mock'},
          );
    } on Object {
      // Push registration is best-effort in pilot builds.
    }
  }

  Future<Map<String, dynamic>> loadPushInspection() async {
    if (!ref.read(backendModeEnabledProvider)) {
      return const {
        'deliveries': <Map<String, dynamic>>[],
        'provider': 'local',
      };
    }
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/push/deliveries?mine=true');
      return {
        'deliveries':
            (response.data?['deliveries'] as List<dynamic>? ?? const [])
                .cast<Map<String, dynamic>>(),
        'provider': response.data?['provider'] ?? 'mock',
        'status': response.data?['status'],
      };
    } on Object {
      return const {
        'deliveries': <Map<String, dynamic>>[],
        'provider': 'unavailable',
      };
    }
  }

  Future<List<Map<String, dynamic>>> loadPushDeliveries() async {
    final inspection = await loadPushInspection();
    return (inspection['deliveries'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>?> loadPushProviderStatus() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/push/provider');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> loadQuietHoursPreferences() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/auth/preferences');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<bool> saveQuietHours({
    required int? startMinutes,
    required int? endMinutes,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    try {
      await ref
          .read(backendApiClientProvider)
          .patch<Map<String, dynamic>>(
            '/auth/preferences',
            data: {
              'quietHoursStart': startMinutes,
              'quietHoursEnd': endMinutes,
            },
          );
      return true;
    } on Object {
      return false;
    }
  }

  Future<bool> sendTestPush() async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    try {
      await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/push/test',
            data: {
              'title': 'Coleggo test push',
              'body': 'Mock push delivery for pilot inspection.',
            },
          );
      return true;
    } on Object {
      return false;
    }
  }

  Future<AppState> _syncServerNotifications(AppState base) async {
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/notifications');
      final rows =
          (response.data?['notifications'] as List<dynamic>? ?? const [])
              .cast<Map<String, dynamic>>();
      if (rows.isEmpty) return base;
      final mapped = rows.map((row) {
        final typeName = row['type'] as String? ?? 'message';
        final type = CommuteNotificationType.values.firstWhere(
          (value) => value.name == typeName,
          orElse: () => CommuteNotificationType.message,
        );
        final priorityName = row['priority'] as String? ?? 'normal';
        final priority = CommuteNotificationPriority.values.firstWhere(
          (value) => value.name == priorityName,
          orElse: () => CommuteNotificationPriority.normal,
        );
        return CommuteNotification(
          id: row['id'] as String,
          type: type,
          title: row['title'] as String? ?? 'Notification',
          body: row['body'] as String? ?? '',
          createdAt:
              DateTime.tryParse(row['createdAt'] as String? ?? '') ??
              DateTime.now(),
          contextRoute: row['contextRoute'] as String?,
          read: row['read'] as bool? ?? false,
          priority: priority,
        );
      }).toList();
      return base.copyWith(notifications: mapped);
    } on Object {
      return base;
    }
  }

  Future<bool> migrateLocalStateToBackend() async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    final result = await ref
        .read(authRepositoryProvider)
        .migrateLocalState(state);
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ??
            'Your local commute data could not be moved to the server.',
      );
      return false;
    }
    return true;
  }

  Future<void> _setAndPersist(AppState next) async {
    state = next.copyWith(isLoading: false, clearError: true);
    try {
      await ref.read(commuteRepositoryProvider).saveState(state);
    } on Object {
      state = state.copyWith(
        errorMessage:
            'Your change was kept for this session but could not be saved.',
      );
    }
  }

  Future<AppState> _withNotification(
    AppState base, {
    required CommuteNotificationType type,
    required String title,
    required String body,
    required CommuteNotificationPriority priority,
    String? contextRoute,
  }) async {
    if (ref.read(backendModeEnabledProvider)) {
      // Server owns notification creation (join, backup, cancel, reminders).
      return _syncServerNotifications(base);
    }
    final result = await ref
        .read(notificationRepositoryProvider)
        .create(
          type: type,
          title: title,
          body: body,
          priority: priority,
          contextRoute: contextRoute,
        );
    if (result.hasError || result.value == null) return base;
    return base.copyWith(notifications: [result.value!, ...base.notifications]);
  }

  Future<void> completeOnboarding() =>
      _setAndPersist(state.copyWith(onboardingComplete: true));

  Future<void> selectWorkplace(String workplaceId, String worksiteId) =>
      _setAndPersist(
        state.copyWith(
          selectedWorkplaceId: workplaceId,
          selectedWorksiteId: worksiteId,
          workplaceVerified: false,
        ),
      );

  /// Refresh the workplace directory cache used by search screens.
  Future<bool> loadWorkplaces() async {
    final repo = ref.read(workplaceRepositoryProvider);
    if (repo is! BackendWorkplaceRepository) return true;
    final result = await repo.load();
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Workplaces could not be loaded from the server.',
      );
      return false;
    }
    return true;
  }

  /// Refresh server-side match rankings for the signed-in profile.
  Future<bool> loadMatches() async {
    if (!ref.read(backendModeEnabledProvider)) return true;
    final profile = state.profile;
    if (profile == null) return true;
    final repo = ref.read(matchRepositoryProvider);
    if (repo is! BackendMatchRepository) return true;
    final result = await repo.loadMatches(profile);
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Matches could not be loaded from the server.',
      );
      return false;
    }
    // Bump state so matchesProvider watchers rebuild against the filled cache.
    state = state.copyWith();
    return true;
  }

  /// Refresh behavioural reliability signals for the signed-in profile.
  Future<bool> loadReliability() async {
    if (!ref.read(backendModeEnabledProvider)) return true;
    final result =
        await ref.read(reliabilityRepositoryProvider).getForProfile('');
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage: result.errorMessage ??
            'Reliability signals could not be loaded from the server.',
      );
      return false;
    }
    await _setAndPersist(
      state.copyWith(reliabilityProfiles: [result.value!]),
    );
    return true;
  }

  Future<Map<String, dynamic>?> resolveInvitationCode(String code) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/workplaces/invite/resolve',
            data: {'invitationCode': code.trim()},
          );
      return response.data?['workplace'] as Map<String, dynamic>?;
    } on Object {
      state = state.copyWith(
        errorMessage: 'That invitation code could not be resolved.',
      );
      return null;
    }
  }

  Future<bool> selectWorkplaceFromInvite({
    required String workplaceId,
    required String worksiteId,
    String? invitationCode,
  }) async {
    await selectWorkplace(workplaceId, worksiteId);
    if (invitationCode != null && invitationCode.isNotEmpty) {
      await _setAndPersist(
        state.copyWith(pendingInvitationCode: invitationCode.trim()),
      );
    }
    return true;
  }

  Future<Map<String, dynamic>?> loadWorkplaceInvitation() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/workplaces/me/invitation');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> rotateWorkplaceInvitation() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>('/workplaces/me/invitation/rotate');
      return response.data;
    } on Object {
      state = state.copyWith(
        errorMessage: 'The invitation code could not be rotated.',
      );
      return null;
    }
  }

  Future<Map<String, dynamic>?> updateCompletedNextJourneyWindow(
    int hours,
  ) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .patch<Map<String, dynamic>>(
            '/workplaces/me/completed-window',
            data: <String, dynamic>{'hours': hours},
          );
      return response.data;
    } on Object {
      state = state.copyWith(
        errorMessage:
            'The completed journey window could not be updated.',
      );
      return null;
    }
  }

  Future<Map<String, dynamic>?> updateCompletedJourneyArchiveWindow(
    int hours,
  ) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .patch<Map<String, dynamic>>(
            '/workplaces/me/archive-window',
            data: <String, dynamic>{'hours': hours},
          );
      return response.data;
    } on Object {
      state = state.copyWith(
        errorMessage:
            'The completed journey archive window could not be updated.',
      );
      return null;
    }
  }

  /// Starts work-email mailbox proof. Returns mock code when the API is in mock mode.
  Future<String?> startWorkEmailVerification(String email) async {
    final workplaceId = state.selectedWorkplaceId;
    final worksiteId = state.selectedWorksiteId;
    if (workplaceId == null || worksiteId == null) return null;
    final result = await ref
        .read(workplaceVerificationRepositoryProvider)
        .start(workplaceId: workplaceId, worksiteId: worksiteId, email: email);
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Your verification code was not sent.',
      );
      return null;
    }
    state = state.copyWith(errorMessage: null);
    return result.value!.mockCode;
  }

  Future<bool> verifyWorkEmail(String email, String code) async {
    final workplaceId = state.selectedWorkplaceId;
    final worksiteId = state.selectedWorksiteId;
    if (workplaceId == null || worksiteId == null) return false;
    final result = await ref
        .read(workplaceVerificationRepositoryProvider)
        .verify(
          workplaceId: workplaceId,
          worksiteId: worksiteId,
          email: email,
          code: code,
        );
    if (result.hasError || result.value != true) return false;
    await _setAndPersist(
      state.copyWith(
        accountSignedIn: true,
        workEmail: email,
        workplaceVerified: true,
      ),
    );
    return true;
  }

  Future<Map<String, dynamic>?> loadOidcStatus() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/auth/oidc/status');
      return response.data;
    } on Object {
      return null;
    }
  }

  /// Loads workplace verification currency and expiry from `/auth/me`.
  Future<Map<String, dynamic>?> loadVerificationStatus() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/auth/me');
      final user = response.data?['user'] as Map<String, dynamic>?;
      final profile = user?['profile'] as Map<String, dynamic>?;
      if (profile == null) return null;
      final worksite = profile['worksite'] as Map<String, dynamic>?;
      final workplace = worksite?['workplace'] as Map<String, dynamic>?;
      return {
        'workplaceVerified': profile['workplaceVerified'] == true,
        'verificationCurrent': profile['verificationCurrent'] == true,
        'verifiedAt': profile['verifiedAt'],
        'verificationExpiresAt': profile['verificationExpiresAt'],
        'verificationValidDays': workplace?['verificationValidDays'],
        'workplaceName': workplace?['name'],
        'workplaceDomain': workplace?['domain'],
        'email': user?['email'],
      };
    } on Object {
      return null;
    }
  }

  /// Starts renewal mailbox proof via `/auth/verify-workplace/start`.
  Future<Map<String, dynamic>?> startWorkplaceVerificationRenewal(
    String email,
  ) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/auth/verify-workplace/start',
            data: {'email': email},
          );
      return response.data;
    } on Object {
      return null;
    }
  }

  /// Confirms renewal mailbox proof via `/auth/verify-workplace`.
  Future<Map<String, dynamic>?> renewWorkplaceVerification(
    String email,
    String code,
  ) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/auth/verify-workplace',
            data: {'email': email, 'code': code},
          );
      final body = response.data;
      if (body?['verified'] == true) {
        await _setAndPersist(
          state.copyWith(workEmail: email, workplaceVerified: true),
        );
      }
      return body;
    } on Object {
      return null;
    }
  }

  Future<void> continueWithoutAccount() async {
    await _setAndPersist(state.copyWith(accountSignedIn: true));
  }

  Future<Map<String, dynamic>?> loadSocialOauthStatus() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    final result = await ref
        .read(authRepositoryProvider)
        .loadSocialOauthStatus();
    if (result.hasError) return null;
    return result.value;
  }

  Future<bool> signInWithEmail(String email, String password) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Email sign-in is available in backend mode.',
      );
      return false;
    }
    final result = await ref
        .read(authRepositoryProvider)
        .login(email, password);
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Email sign-in could not be completed.',
      );
      return false;
    }
    final user = result.value!;
    final verified = user.profile?.verifiedWorkplace == true;
    await _setAndPersist(
      state.copyWith(
        accountSignedIn: true,
        workEmail: user.email,
        workplaceVerified: verified || state.workplaceVerified,
        onboardingComplete: true,
      ),
    );
    await _registerMockPushDevice();
    await syncFromServer();
    return true;
  }

  Future<SocialSignInResult> signInWithSocialProvider(String provider) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Social sign-in is available in backend mode.',
      );
      return SocialSignInResult.failed;
    }
    final auth = ref.read(authRepositoryProvider);
    final start = await auth.beginSocialLogin(provider: provider);
    if (start.hasError || start.value == null) {
      state = state.copyWith(
        errorMessage: start.errorMessage ?? 'Social sign-in is not available.',
      );
      return SocialSignInResult.failed;
    }
    final authorizeUrl = start.value!;
    final code =
        Uri.tryParse(
          authorizeUrl.startsWith('http')
              ? authorizeUrl
              : 'http://localhost$authorizeUrl',
        )?.queryParameters['code'] ??
        'mock-$provider-code';
    final completed = await auth.completeSocialLogin(
      provider: provider,
      code: code,
      worksiteId: state.selectedWorksiteId,
    );
    if (completed.hasError || completed.value == null) {
      final message = completed.errorMessage ?? '';
      if (message.contains('already uses this email') ||
          message.contains('link this provider')) {
        state = state.copyWith(errorMessage: message);
        return SocialSignInResult.needsLink;
      }
      state = state.copyWith(
        errorMessage: message.isEmpty
            ? 'Social sign-in could not be completed.'
            : message,
      );
      return SocialSignInResult.failed;
    }
    final user = completed.value!;
    final verified = user.profile?.verifiedWorkplace == true;
    await _setAndPersist(
      state.copyWith(
        accountSignedIn: true,
        workEmail: user.email,
        workplaceVerified: verified,
        onboardingComplete: true,
        clearPendingInvitation: true,
      ),
    );
    await _registerMockPushDevice();
    await syncFromServer();
    return SocialSignInResult.success;
  }

  Future<bool> linkSocialProvider(String provider) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Linked accounts are available in backend mode.',
      );
      return false;
    }
    final auth = ref.read(authRepositoryProvider);
    final start = await auth.beginSocialLogin(provider: provider);
    if (start.hasError || start.value == null) {
      state = state.copyWith(
        errorMessage: start.errorMessage ?? 'That provider is not available.',
      );
      return false;
    }
    final authorizeUrl = start.value!;
    final code =
        Uri.tryParse(
          authorizeUrl.startsWith('http')
              ? authorizeUrl
              : 'http://localhost$authorizeUrl',
        )?.queryParameters['code'] ??
        'mock-$provider-code';
    final linked = await auth.linkSocialProvider(
      provider: provider,
      code: code,
    );
    if (linked.hasError) {
      state = state.copyWith(
        errorMessage:
            linked.errorMessage ?? 'That provider could not be linked.',
      );
      return false;
    }
    return true;
  }

  Future<bool> unlinkSocialProvider(String provider) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Linked accounts are available in backend mode.',
      );
      return false;
    }
    final result = await ref
        .read(authRepositoryProvider)
        .unlinkSocialProvider(provider: provider);
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'That provider could not be unlinked.',
      );
      return false;
    }
    return true;
  }

  Future<Map<String, dynamic>?> loadSignInMethods() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    final result = await ref.read(authRepositoryProvider).loadSignInMethods();
    if (result.hasError) return null;
    return result.value;
  }

  Future<bool> setAccountPassword({
    required String password,
    String? currentPassword,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Passwords are available in backend mode.',
      );
      return false;
    }
    final result = await ref
        .read(authRepositoryProvider)
        .setPassword(password: password, currentPassword: currentPassword);
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Your password could not be saved.',
      );
      return false;
    }
    return true;
  }

  Future<bool> registerEmailAccount({
    required String email,
    required String password,
    required String firstName,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Email registration is available in backend mode.',
      );
      return false;
    }
    final worksiteId = state.selectedWorksiteId;
    if (worksiteId == null) {
      state = state.copyWith(
        errorMessage: 'Select a workplace before creating an account.',
      );
      return false;
    }
    final result = await ref
        .read(authRepositoryProvider)
        .registerAccount(
          email: email,
          password: password,
          firstName: firstName,
          worksiteId: worksiteId,
          invitationCode: state.pendingInvitationCode,
        );
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Your account could not be created.',
      );
      return false;
    }
    final user = result.value!;
    await _setAndPersist(
      state.copyWith(
        accountSignedIn: true,
        workEmail: user.email,
        workplaceVerified: user.profile?.verifiedWorkplace == true,
        onboardingComplete: true,
        clearPendingInvitation: true,
      ),
    );
    await _registerMockPushDevice();
    await syncFromServer();
    return true;
  }

  Future<List<Map<String, dynamic>>> listSocialIdentities() async {
    if (!ref.read(backendModeEnabledProvider)) return const [];
    final result = await ref
        .read(authRepositoryProvider)
        .listSocialIdentities();
    if (result.hasError || result.value == null) return const [];
    return result.value!;
  }

  /// Completes mock workplace SSO without opening a browser.
  /// Real IdP browser redirects remain deferred.
  Future<bool> signInWithWorkplaceSso() async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Workplace SSO is available in backend mode.',
      );
      return false;
    }
    final auth = ref.read(authRepositoryProvider);
    final start = await auth.beginOidcLogin();
    if (start.hasError || start.value == null) {
      state = state.copyWith(
        errorMessage: start.errorMessage ?? 'Workplace SSO is not available.',
      );
      return false;
    }
    final authorizeUrl = start.value!;
    final code =
        Uri.tryParse(
          authorizeUrl.startsWith('http')
              ? authorizeUrl
              : 'http://localhost$authorizeUrl',
        )?.queryParameters['code'] ??
        'pilot-code';
    final completed = await auth.completeOidcLogin(
      code: code,
      worksiteId: state.selectedWorksiteId,
    );
    if (completed.hasError || completed.value == null) {
      state = state.copyWith(
        errorMessage:
            completed.errorMessage ?? 'Workplace SSO could not be completed.',
      );
      return false;
    }
    final user = completed.value!;
    final verified = user.profile?.verifiedWorkplace == true;
    await _setAndPersist(
      state.copyWith(
        accountSignedIn: true,
        workEmail: user.email,
        workplaceVerified: verified,
        onboardingComplete: verified || state.onboardingComplete,
      ),
    );
    await _registerMockPushDevice();
    await syncFromServer();
    return true;
  }

  Future<void> saveProfileAndCommute(CommuterProfile profile) async {
    final commute = ref.read(commuteRepositoryProvider).createFor(profile);
    final backendMode = ref.read(backendModeEnabledProvider);
    final requests = state.requests.isEmpty && !backendMode
        ? ref.read(rideRequestRepositoryProvider).seededRequests()
        : state.requests;
    final circles = state.circles.isEmpty && !backendMode
        ? MockData.commuteCircles()
        : state.circles;
    final journeys = state.journeys.isEmpty && !backendMode
        ? MockData.journeys()
        : state.journeys;
    final commuteRequests = state.commuteRequests.isEmpty && !backendMode
        ? MockData.commuteRequests()
        : state.commuteRequests;
    final reliabilityProfiles =
        state.reliabilityProfiles.isEmpty && !backendMode
        ? [MockData.reliabilityFor(profile.id)]
        : state.reliabilityProfiles;
    await _setAndPersist(
      state.copyWith(
        profile: profile,
        commute: commute,
        requests: requests,
        circles: circles,
        journeys: journeys,
        commuteRequests: commuteRequests,
        reliabilityProfiles: reliabilityProfiles,
        activeCircleId: circles.isEmpty ? null : circles.first.id,
      ),
    );
    if (backendMode) {
      await syncFromServer();
    }
  }

  Future<void> syncFromServer() async {
    if (!ref.read(backendModeEnabledProvider)) return;
    final circlesResult = await ref
        .read(commuteCircleRepositoryProvider)
        .getCircles();
    final journeysResult = await ref
        .read(journeyRepositoryProvider)
        .getJourneys();
    final recentJourneysResult = await ref
        .read(journeyRepositoryProvider)
        .getRecentJourneys();
    final requestsResult = await ref
        .read(commuteRequestRepositoryProvider)
        .getRequests();
    final profilesRepo = ref.read(profileRepositoryProvider);
    if (profilesRepo is BackendProfileRepository) {
      await profilesRepo.load();
    }
    await loadWorkplaces();
    await loadMatches();
    final reliabilityResult =
        await ref.read(reliabilityRepositoryProvider).getForProfile('');
    var next = state;
    if (!circlesResult.hasError && circlesResult.value != null) {
      next = next.copyWith(circles: circlesResult.value);
    }
    if (!journeysResult.hasError && journeysResult.value != null) {
      next = next.copyWith(journeys: journeysResult.value);
    }
    if (!recentJourneysResult.hasError && recentJourneysResult.value != null) {
      next = next.copyWith(recentJourneys: recentJourneysResult.value);
    }
    if (!requestsResult.hasError && requestsResult.value != null) {
      next = next.copyWith(commuteRequests: requestsResult.value);
    }
    if (!reliabilityResult.hasError && reliabilityResult.value != null) {
      next = next.copyWith(reliabilityProfiles: [reliabilityResult.value!]);
    }
    final journeyCircleIds = next.journeys
        .map((journey) => journey.circleId)
        .where((id) => id.isNotEmpty)
        .toSet();
    if (journeyCircleIds.isNotEmpty &&
        (next.activeCircleId == null ||
            !journeyCircleIds.contains(next.activeCircleId))) {
      next = next.copyWith(activeCircleId: journeyCircleIds.first);
    } else if (next.activeCircleId == null && next.circles.isNotEmpty) {
      next = next.copyWith(activeCircleId: next.circles.first.id);
    }
    next = await _syncServerNotifications(next);
    await flushOfflineOutbox();
    await _setAndPersist(next);
  }

  Future<void> selectActiveCircle(String circleId) async {
    if (circleId.isEmpty || state.activeCircleId == circleId) return;
    final exists = state.circles.any((circle) => circle.id == circleId);
    if (!exists) return;
    await _setAndPersist(state.copyWith(activeCircleId: circleId));
  }

  Future<void> pauseCircle(String circleId) async {
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .pauseCircle(circles: state.circles, circleId: circleId);
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.pauseCircle, {
          'circleId': circleId,
        }, idempotencyKey: 'circle-pause-$circleId');
        final optimistic = state.circles
            .map(
              (circle) => circle.id == circleId
                  ? circle.copyWith(state: CommuteCircleState.paused)
                  : circle,
            )
            .toList();
        await _setAndPersist(
          state.copyWith(
            circles: optimistic,
            errorMessage:
                'You are offline. Pause will sync when connectivity returns.',
          ),
        );
        return;
      }
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'The circle could not be paused.',
      );
      return;
    }
    await _setAndPersist(state.copyWith(circles: result.value));
  }

  Future<void> resumeCircle(String circleId) async {
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .resumeCircle(circles: state.circles, circleId: circleId);
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.resumeCircle, {
          'circleId': circleId,
        }, idempotencyKey: 'circle-resume-$circleId');
        final optimistic = state.circles.map((circle) {
          if (circle.id != circleId) return circle;
          final nextState = circle.members.length >= circle.availableSeats
              ? CommuteCircleState.full
              : CommuteCircleState.active;
          return circle.copyWith(state: nextState);
        }).toList();
        await _setAndPersist(
          state.copyWith(
            circles: optimistic,
            errorMessage:
                'You are offline. Resume will sync when connectivity returns.',
          ),
        );
        return;
      }
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'The circle could not be resumed.',
      );
      return;
    }
    await _setAndPersist(state.copyWith(circles: result.value));
  }

  /// Transfers organiser responsibility to another Circle member.
  Future<void> transferCircleOrganiser({
    required String circleId,
    required String profileId,
  }) async {
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .transferOrganiser(
          circles: state.circles,
          circleId: circleId,
          profileId: profileId,
        );
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage: result.errorMessage ??
            'Organiser responsibility could not be transferred.',
      );
      return;
    }
    await _setAndPersist(
      state.copyWith(
        circles: result.value,
        errorMessage: null,
      ),
    );
  }

  /// Nominates a Circle-level backup driver (organiser only). Distinct from
  /// journey-level [selectBackupDriver] used after a cancellation.
  Future<void> nominateCircleBackupDriver({
    required String circleId,
    required String profileId,
  }) async {
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .nominateBackupDriver(
          circles: state.circles,
          circleId: circleId,
          profileId: profileId,
        );
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.nominateBackupDriver, {
          'circleId': circleId,
          'profileId': profileId,
        }, idempotencyKey: 'circle-backup-$circleId-$profileId');
        final optimistic = state.circles.map((circle) {
          if (circle.id != circleId) return circle;
          return circle.copyWith(
            members: circle.members
                .map(
                  (member) => member.profileId == profileId
                      ? CircleMember(
                          profileId: member.profileId,
                          role: CircleMemberRole.backupDriver,
                          status: member.status,
                        )
                      : member,
                )
                .toList(),
          );
        }).toList();
        await _setAndPersist(
          state.copyWith(
            circles: optimistic,
            errorMessage:
                'You are offline. Backup nomination will sync when connectivity returns.',
          ),
        );
        return;
      }
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'The backup driver could not be nominated.',
      );
      return;
    }
    final next = await _withNotification(
      state.copyWith(circles: result.value),
      type: CommuteNotificationType.backupDriver,
      title: 'Backup driver nominated',
      body:
          'This Circle now has a named backup driver for disruption coverage.',
      priority: CommuteNotificationPriority.actionRequired,
      contextRoute: '/circles/$circleId',
    );
    await _setAndPersist(next);
  }

  Future<Map<String, dynamic>?> loadCostShareSuggestion(
    String circleId, {
    String corridorBand = 'medium',
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>(
            '/circles/$circleId/cost-share-suggestion',
            queryParameters: {'band': corridorBand},
          );
      return response.data?['suggestion'] as Map<String, dynamic>?;
    } on Object {
      return null;
    }
  }

  Future<bool> applyCostShareSuggestion({
    required String circleId,
    String corridorBand = 'medium',
    bool clear = false,
    String? agreement,
    int? amountPence,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    final idempotencyKey =
        'cost-share-$circleId-${clear ? 'clear' : corridorBand}-${DateTime.now().microsecondsSinceEpoch}';
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .applyCostShare(
          circles: state.circles,
          circleId: circleId,
          corridorBand: corridorBand,
          clear: clear,
          idempotencyKey: idempotencyKey,
        );
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.applyCostShare, {
          'circleId': circleId,
          'corridorBand': corridorBand,
          'clear': clear,
          if (agreement != null) 'agreement': agreement,
          if (amountPence != null) 'amountPence': amountPence,
        }, idempotencyKey: idempotencyKey);
        final optimistic = state.circles.map((circle) {
          if (circle.id != circleId) return circle;
          if (clear) return circle.copyWith(clearCostShare: true);
          return circle.copyWith(
            costShareAgreement:
                agreement ??
                'Optional fuel and running-cost share between colleagues. Not a taxi fare and not driver earnings.',
            costShareAmountPence: amountPence,
            corridorBand: corridorBand,
          );
        }).toList();
        await _setAndPersist(
          state.copyWith(
            circles: optimistic,
            errorMessage:
                'You are offline. Cost-share will sync when connectivity returns.',
          ),
        );
        return true;
      }
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'Cost-share could not be updated.',
      );
      return false;
    }
    await _setAndPersist(state.copyWith(circles: result.value));
    return true;
  }

  Future<void> replacePickupStops({
    required String circleId,
    required List<String> labels,
  }) async {
    final circle = state.circles.where((item) => item.id == circleId).firstOrNull;
    if (circle == null) return;
    if (labels.length > 6) {
      state = state.copyWith(
        errorMessage: 'A Circle can have at most 6 public pickup stops.',
      );
      return;
    }
    final activeMembers = circle.members
        .where((member) => member.status == CircleParticipationStatus.active)
        .length;
    if (activeMembers > circle.availableSeats &&
        ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage:
            'This Circle has more active members than seats. Free a place before changing pickups.',
      );
      return;
    }
    if (ref.read(backendModeEnabledProvider)) {
      try {
        await ref.read(backendApiClientProvider).put<Map<String, dynamic>>(
          '/circles/$circleId/pickup-stops',
          data: {
            'stops': labels.map((label) => {'label': label}).toList(),
          },
          idempotencyKey:
              'circle-pickup-stops-$circleId-${DateTime.now().microsecondsSinceEpoch}',
        );
        await syncFromServer();
      } on DioException catch (error) {
        state = state.copyWith(errorMessage: handleDioError(error));
      }
      return;
    }
    final stops = [
      for (var index = 0; index < labels.length; index += 1)
        CirclePickupStop(
          id: 'stop-$circleId-${index + 1}',
          sequence: index + 1,
          label: labels[index],
        ),
    ];
    final updated = state.circles.map((item) {
      if (item.id != circleId) return item;
      return item.copyWith(
        pickupStops: stops,
        meetingPointArea: stops.isEmpty ? item.meetingPointArea : stops.first.label,
        members: item.members
            .map((member) => member.copyWith(clearPickupStop: true))
            .toList(),
      );
    }).toList();
    await _setAndPersist(state.copyWith(circles: updated, clearError: true));
  }

  Future<void> choosePickupStop({
    required String circleId,
    required String? pickupStopId,
  }) async {
    final profileId = state.profile?.id;
    if (profileId == null) return;
    if (ref.read(backendModeEnabledProvider)) {
      try {
        await ref.read(backendApiClientProvider).post<Map<String, dynamic>>(
          '/circles/$circleId/my-pickup-stop',
          data: {'pickupStopId': pickupStopId},
          idempotencyKey:
              'circle-my-pickup-$circleId-${DateTime.now().microsecondsSinceEpoch}',
        );
        await syncFromServer();
      } on DioException catch (error) {
        state = state.copyWith(errorMessage: handleDioError(error));
      }
      return;
    }
    final updated = state.circles.map((circle) {
      if (circle.id != circleId) return circle;
      return circle.copyWith(
        members: circle.members.map((member) {
          if (member.profileId != profileId) return member;
          return pickupStopId == null
              ? member.copyWith(clearPickupStop: true)
              : member.copyWith(pickupStopId: pickupStopId);
        }).toList(),
      );
    }).toList();
    await _setAndPersist(state.copyWith(circles: updated));
  }

  Future<void> updateCircleDetails({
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
  }) async {
    final payload = <String, dynamic>{
      'circleId': circleId,
      if (seats != null) 'seats': seats,
      if (days != null) 'days': days,
      if (meetingPointLabel != null) 'meetingPointLabel': meetingPointLabel,
      if (meetingPlaceId != null) 'meetingPlaceId': meetingPlaceId,
      if (clearPickupRecognitionNote)
        'clearPickupRecognitionNote': true
      else if (pickupRecognitionNote != null)
        'pickupRecognitionNote': pickupRecognitionNote,
      if (departureWindow != null) 'departureWindow': departureWindow,
      if (clearReturnRide)
        'clearReturnRide': true
      else if (returnDepartureWindow != null)
        'returnDepartureWindow': returnDepartureWindow,
      if (costShareAgreement != null) 'costShareAgreement': costShareAgreement,
      if (costShareAmountPence != null)
        'costShareAmountPence': costShareAmountPence,
    };
    final idempotencyKey =
        'circle-patch-$circleId-${DateTime.now().microsecondsSinceEpoch}';
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .updateCircleDetails(
          circles: state.circles,
          circleId: circleId,
          seats: seats,
          days: days,
          meetingPointLabel: meetingPointLabel,
          meetingPlaceId: meetingPlaceId,
          pickupRecognitionNote: pickupRecognitionNote,
          clearPickupRecognitionNote: clearPickupRecognitionNote,
          departureWindow: departureWindow,
          returnDepartureWindow: returnDepartureWindow,
          clearReturnRide: clearReturnRide,
          costShareAgreement: costShareAgreement,
          costShareAmountPence: costShareAmountPence,
          idempotencyKey: idempotencyKey,
        );
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(
          OutboxOperationType.updateCircleDetails,
          payload,
          idempotencyKey: idempotencyKey,
        );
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
        final optimistic = state.circles.map((circle) {
          if (circle.id != circleId) return circle;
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
        }).toList();
        await _setAndPersist(
          state.copyWith(
            circles: optimistic,
            errorMessage:
                'You are offline. Circle details will sync when connectivity returns.',
          ),
        );
        return;
      }
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Circle details could not be updated.',
      );
      return;
    }
    await _setAndPersist(state.copyWith(circles: result.value));
  }

  Future<bool> reportIncident({
    required String circleId,
    required String category,
    required String summary,
    String? journeyId,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage: 'Incident reporting is available in backend mode.',
      );
      return false;
    }
    try {
      await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/incidents',
            data: {
              'circleId': circleId,
              'category': category,
              'summary': summary,
              if (journeyId != null) 'journeyId': journeyId,
            },
            idempotencyKey:
                'incident-$circleId-${DateTime.now().microsecondsSinceEpoch}',
          );
      return true;
    } on Object {
      state = state.copyWith(
        errorMessage: 'The incident report could not be submitted.',
      );
      return false;
    }
  }

  Future<Map<String, dynamic>?> loadEfficiencyMetrics() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/metrics/efficiency');
      return response.data;
    } on Object {
      state = state.copyWith(
        errorMessage: 'Efficiency metrics could not be loaded.',
      );
      return null;
    }
  }

  /// Employer-safe efficiency pack for clipboard export (markdown by default).
  Future<String?> loadEfficiencyExport({String format = 'markdown'}) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<String>(
            '/metrics/efficiency/export',
            queryParameters: {'format': format},
            options: Options(responseType: ResponseType.plain),
          );
      return response.data;
    } on Object {
      state = state.copyWith(
        errorMessage: 'Efficiency export could not be loaded.',
      );
      return null;
    }
  }

  Future<Map<String, dynamic>?> loadCapacityHints() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/metrics/capacity-hints');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> loadSloSnapshot() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/metrics/slo');
      return response.data?['slo'] as Map<String, dynamic>?;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> loadRateLimitSnapshot() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/metrics/rate-limits');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<List<Map<String, dynamic>>> loadAuditEvents() async {
    if (!ref.read(backendModeEnabledProvider)) return const [];
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/metrics/audit-events');
      return (response.data?['events'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
    } on Object {
      return const [];
    }
  }

  Future<bool> saveValidationSession({
    required String participantAlias,
    required Map<String, String> taskOutcomes,
    String? device,
    String? observations,
    String? severity,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    try {
      await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/validation/sessions',
            data: {
              'participantAlias': participantAlias,
              'taskOutcomes': taskOutcomes,
              if (device != null) 'device': device,
              if (observations != null) 'observations': observations,
              if (severity != null) 'severity': severity,
            },
          );
      return true;
    } on Object {
      state = state.copyWith(
        errorMessage: 'The validation session could not be saved.',
      );
      return false;
    }
  }

  Future<Map<String, dynamic>?> loadValidationSummary() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/validation/summary');
      return response.data?['summary'] as Map<String, dynamic>?;
    } on Object {
      return null;
    }
  }

  Future<List<Map<String, dynamic>>> loadValidationSessions() async {
    if (!ref.read(backendModeEnabledProvider)) return const [];
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/validation/sessions');
      return (response.data?['sessions'] as List<dynamic>? ?? const [])
          .cast<Map<String, dynamic>>();
    } on Object {
      return const [];
    }
  }

  Future<String?> exportValidationMarkdown() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<String>('/validation/export?format=markdown');
      return response.data;
    } on Object {
      return null;
    }
  }

  /// Same-day colleague rides to the caller's worksite, with seats still open.
  Future<List<SeatBoardRide>> loadSeatBoard() async {
    final profile = state.profile;
    if (profile == null) return const [];
    if (!ref.read(backendModeEnabledProvider)) {
      return buildLocalSeatBoard(
        circles: state.circles,
        journeys: state.journeys,
        worksiteId: profile.worksiteId,
        viewerProfileId: profile.id,
      );
    }
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/journeys/seat-board');
      return (response.data?['rides'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(SeatBoardRide.fromJson)
          .where((ride) => ride.circleId.isNotEmpty)
          .toList();
    } on DioException catch (error) {
      state = state.copyWith(errorMessage: handleDioError(error));
      rethrow;
    }
  }

  Future<void> updateCommute(Commute commute) {
    final profile = state.profile;
    final corridor = ref
        .read(workplaceRepositoryProvider)
        .corridorFor(commute.homeArea);
    final updatedProfile = profile?.copyWith(
      homeArea: commute.homeArea,
      corridor: corridor,
      worksiteId: commute.worksiteId,
      days: commute.days,
      arrivalMinutes: commute.arrivalMinutes,
      departureMinutes: commute.departureMinutes,
    );
    return _setAndPersist(
      state.copyWith(commute: commute, profile: updatedProfile),
    );
  }

  Future<bool> sendRequest(String profileId, RequestKind kind) async {
    final duplicate = state.requests.any(
      (request) =>
          request.profileId == profileId &&
          request.status == RequestStatus.pending,
    );
    if (duplicate) return false;
    final profile = ref.read(profileRepositoryProvider).getById(profileId);
    final request = RideRequest(
      id: 'local-${DateTime.now().microsecondsSinceEpoch}',
      profileId: profileId,
      direction: RequestDirection.outgoing,
      kind: kind,
      status: RequestStatus.pending,
      createdAt: DateTime.now(),
      recurringDays: state.profile?.days.intersection(profile.days) ?? const {},
    );
    await _setAndPersist(
      state.copyWith(requests: [...state.requests, request]),
    );
    return true;
  }

  Future<void> updateRequest(String id, RequestStatus status) async {
    final requests = state.requests.map((request) {
      if (request.id != id) return request;
      final allowed = switch ((request.direction, request.status, status)) {
        (
          RequestDirection.incoming,
          RequestStatus.pending,
          RequestStatus.accepted,
        ) =>
          true,
        (
          RequestDirection.incoming,
          RequestStatus.pending,
          RequestStatus.declined,
        ) =>
          true,
        (
          RequestDirection.outgoing,
          RequestStatus.pending,
          RequestStatus.cancelled,
        ) =>
          true,
        _ => false,
      };
      return allowed ? request.copyWith(status: status) : request;
    }).toList();
    await _setAndPersist(state.copyWith(requests: requests));
  }

  Future<bool> requestToJoinCircle(String circleId) async {
    final profile = state.profile;
    final commute = state.commute;
    if (profile == null || commute == null) return false;
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .requestToJoin(
          currentRequests: state.commuteRequests,
          requesterProfileId: profile.id,
          circleId: circleId,
          commute: commute,
          profile: profile,
        );
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.joinCircle, {
          'circleId': circleId,
        }, idempotencyKey: 'join-$circleId-${profile.id}');
        state = state.copyWith(
          errorMessage:
              'You are offline. The join request will send when connectivity returns.',
        );
        return true;
      }
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'Your join request was not sent.',
      );
      return false;
    }
    final next = await _withNotification(
      state.copyWith(
        commuteRequests: [...state.commuteRequests, result.value!],
      ),
      type: CommuteNotificationType.joinRequest,
      title: 'Circle request sent',
      body: 'Your request to join this Commute Circle has been saved.',
      priority: CommuteNotificationPriority.normal,
      contextRoute: '/circles/$circleId',
    );
    await _setAndPersist(next);
    return true;
  }

  Future<void> updateCommuteRequest(
    String id,
    CommuteRequestStatus status,
  ) async {
    final currentRequest = state.commuteRequests
        .where((request) => request.id == id)
        .firstOrNull;
    if (currentRequest == null) return;
    final requests = state.commuteRequests
        .map(
          (request) =>
              request.id == id ? request.copyWith(status: status) : request,
        )
        .toList();
    var circles = state.circles;
    var activeCircleId = state.activeCircleId;
    final membershipResult = await ref
        .read(commuteCircleRepositoryProvider)
        .applyMembershipDecision(
          circles: state.circles,
          request: currentRequest,
          status: status,
        );
    if (!membershipResult.hasError && membershipResult.value != null) {
      circles = membershipResult.value!;
    }
    if (status == CommuteRequestStatus.accepted &&
        currentRequest.type == CommuteRequestType.joinCircle &&
        currentRequest.circleId != null) {
      activeCircleId = currentRequest.circleId;
    }
    var next = state.copyWith(
      commuteRequests: requests,
      circles: circles,
      activeCircleId: activeCircleId,
    );
    if (status == CommuteRequestStatus.accepted) {
      next = await _withNotification(
        next,
        type: CommuteNotificationType.joinRequest,
        title: 'Circle request accepted',
        body: 'A colleague has been added to the Commute Circle.',
        priority: CommuteNotificationPriority.actionRequired,
        contextRoute: currentRequest.circleId == null
            ? '/requests'
            : '/circles/${currentRequest.circleId}',
      );
    }
    await _setAndPersist(next);
  }

  Future<void> pauseCircleParticipation(String circleId, bool paused) async {
    final profileId = state.profile?.id;
    if (profileId == null) return;
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .pauseParticipation(
          circles: state.circles,
          circleId: circleId,
          profileId: profileId,
          paused: paused,
        );
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.pauseParticipation, {
          'circleId': circleId,
          'profileId': profileId,
          'paused': paused,
        }, idempotencyKey: 'member-pause-$circleId-$profileId-$paused');
        final optimistic = state.circles.map((circle) {
          if (circle.id != circleId) return circle;
          return circle.copyWith(
            members: circle.members
                .map(
                  (member) => member.profileId == profileId
                      ? CircleMember(
                          profileId: member.profileId,
                          role: member.role,
                          status: paused
                              ? CircleParticipationStatus.paused
                              : CircleParticipationStatus.active,
                        )
                      : member,
                )
                .toList(),
          );
        }).toList();
        await _setAndPersist(
          state.copyWith(
            circles: optimistic,
            errorMessage:
                'You are offline. Participation will sync when connectivity returns.',
          ),
        );
        return;
      }
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Your circle participation was not updated.',
      );
      return;
    }
    await _setAndPersist(state.copyWith(circles: result.value));
  }

  Future<void> leaveCircle(String circleId) async {
    final profileId = state.profile?.id;
    if (profileId == null) return;
    final result = await ref
        .read(commuteCircleRepositoryProvider)
        .leaveCircle(
          circles: state.circles,
          circleId: circleId,
          profileId: profileId,
        );
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.leaveCircle, {
          'circleId': circleId,
          'profileId': profileId,
        }, idempotencyKey: 'member-leave-$circleId-$profileId');
        await _setAndPersist(
          state.copyWith(
            circles: state.circles
                .where((circle) => circle.id != circleId)
                .toList(),
            activeCircleId: state.activeCircleId == circleId
                ? null
                : state.activeCircleId,
            errorMessage:
                'You are offline. Leave will sync when connectivity returns.',
          ),
        );
        return;
      }
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'You could not leave this circle.',
      );
      return;
    }
    await _setAndPersist(
      state.copyWith(
        circles: result.value,
        activeCircleId: state.activeCircleId == circleId
            ? null
            : state.activeCircleId,
      ),
    );
  }

  Future<void> setJourneyAttendance(
    String journeyId,
    JourneyAttendanceStatus status,
  ) async {
    final profileId = state.profile?.id;
    if (profileId == null) return;
    final selectedJourney = state.journeys
        .where((item) => item.id == journeyId)
        .firstOrNull;
    if (selectedJourney == null) return;
    final journeys = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final attendance = [
        ...journey.attendance.where((item) => item.profileId != profileId),
        JourneyAttendance(
          profileId: profileId,
          status: status,
          updatedAt: DateTime.now(),
        ),
      ];
      return journey.copyWith(attendance: attendance);
    }).toList();
    final next = await _withNotification(
      state.copyWith(journeys: journeys),
      type: CommuteNotificationType.journeyConfirmation,
      title: 'Journey response saved',
      body: 'Your attendance response has been recorded for the next commute.',
      priority: status == JourneyAttendanceStatus.undecided
          ? CommuteNotificationPriority.normal
          : CommuteNotificationPriority.actionRequired,
      contextRoute: '/circles/${selectedJourney.circleId}',
    );
    await _setAndPersist(next);
    await _syncJourneyWrite(OutboxOperationType.confirmAttendance, {
      'journeyId': journeyId,
      'status': status.name,
    });
  }

  Future<void> acknowledgeMeetingPoint(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.acknowledgeMeetingPoint(
      journeyId: journeyId,
      idempotencyKey: 'pickup-ack-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) return;
    final journeys = await journeyRepo.getJourneys();
    if (journeys.hasError || journeys.value == null) return;
    await _setAndPersist(state.copyWith(journeys: journeys.value!));
  }

  Future<void> clearAcknowledgeMeetingPoint(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearAcknowledgeMeetingPoint(
      journeyId: journeyId,
      idempotencyKey:
          'clear-pickup-ack-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear pickup acknowledgement.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> markWalkingToPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markWalkingToPickup(
      journeyId: journeyId,
      idempotencyKey:
          'walking-pickup-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark on the way to pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount:
              card.meetingPointAcknowledgedByMe
                  ? card.meetingPointAcknowledgedCount
                  : card.meetingPointAcknowledgedCount + 1,
          meetingPointAcknowledgedByMe: true,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupByMe
              ? card.walkingToPickupCount
              : card.walkingToPickupCount + 1,
          walkingToPickupByMe: true,
          canMarkWalkingToPickup: false,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: card.timingNote,
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markSpottedVehicle(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markSpottedVehicle(
      journeyId: journeyId,
      idempotencyKey:
          'spot-vehicle-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark that you can see the vehicle.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearSpottedVehicle(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearSpottedVehicle(
      journeyId: journeyId,
      idempotencyKey:
          'clear-spot-vehicle-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear spotted vehicle.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearWalkingToPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearWalkingToPickup(
      journeyId: journeyId,
      idempotencyKey:
          'clear-walking-pickup-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear on the way to pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearWaitingAtPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearWaitingAtPickup(
      journeyId: journeyId,
      idempotencyKey:
          'clear-waiting-pickup-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear waiting at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearBoarded(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearBoarded(
      journeyId: journeyId,
      idempotencyKey:
          'clear-boarded-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'Could not clear boarded.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> markWaitingAtPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markWaitingAtPickup(
      journeyId: journeyId,
      idempotencyKey:
          'waiting-pickup-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark waiting at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount:
              card.meetingPointAcknowledgedByMe
                  ? card.meetingPointAcknowledgedCount
                  : card.meetingPointAcknowledgedCount + 1,
          meetingPointAcknowledgedByMe: true,
          waitingAtPickupCount: card.waitingAtPickupByMe
              ? card.waitingAtPickupCount
              : card.waitingAtPickupCount + 1,
          waitingAtPickupByMe: true,
          canMarkWaitingAtPickup: false,
          walkingToPickupCount: card.walkingToPickupByMe
              ? card.walkingToPickupCount
              : card.walkingToPickupCount + 1,
          walkingToPickupByMe: true,
          canMarkWalkingToPickup: false,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: card.timingNote,
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markBoarded(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markBoarded(
      journeyId: journeyId,
      idempotencyKey:
          'boarded-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'Could not mark boarded.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount:
              card.meetingPointAcknowledgedByMe
                  ? card.meetingPointAcknowledgedCount
                  : card.meetingPointAcknowledgedCount + 1,
          meetingPointAcknowledgedByMe: true,
          waitingAtPickupCount: card.waitingAtPickupByMe
              ? card.waitingAtPickupCount
              : card.waitingAtPickupCount + 1,
          waitingAtPickupByMe: true,
          canMarkWaitingAtPickup: false,
          walkingToPickupCount: card.walkingToPickupByMe
              ? card.walkingToPickupCount
              : card.walkingToPickupCount + 1,
          walkingToPickupByMe: true,
          canMarkWalkingToPickup: false,
          boardedCount: card.boardedByMe
              ? card.boardedCount
              : card.boardedCount + 1,
          boardedByMe: true,
          canMarkBoarded: false,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: card.timingNote,
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markPassengerArrivedAtWorksite(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markPassengerArrivedAtWorksite(
      journeyId: journeyId,
      idempotencyKey:
          'passenger-worksite-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark arrival at worksite.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearPassengerArrivedAtWorksite(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearPassengerArrivedAtWorksite(
      journeyId: journeyId,
      idempotencyKey:
          'clear-passenger-worksite-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear arrival at worksite.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> refreshProgressSignal(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.refreshProgressSignal(
      journeyId: journeyId,
      idempotencyKey:
          'refresh-progress-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not confirm this progress mark.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> refreshReadinessSignal(
    String journeyId, {
    String? signalKey,
  }) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.refreshReadinessSignal(
      journeyId: journeyId,
      signalKey: signalKey,
      idempotencyKey:
          'refresh-readiness-$journeyId-${signalKey ?? 'top'}-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not confirm this readiness mark.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> refreshDelaySignal(
    String journeyId, {
    required String role,
  }) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.refreshDelaySignal(
      journeyId: journeyId,
      role: role,
      idempotencyKey:
          'refresh-delay-$role-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not confirm this delay estimate.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> refreshSkipSignal(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.refreshSkipSignal(
      journeyId: journeyId,
      idempotencyKey:
          'refresh-skip-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not confirm this skip mark.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> refreshAckSignal(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.refreshAckSignal(
      journeyId: journeyId,
      idempotencyKey:
          'refresh-ack-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage: result.errorMessage
            ?? 'Could not confirm this pickup acknowledgement.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> refreshThanksSignal(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.refreshThanksSignal(
      journeyId: journeyId,
      idempotencyKey:
          'refresh-thanks-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not confirm this thank-you mark.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> refreshFeedbackSignal(
    String journeyId, {
    String? aboutProfileId,
  }) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.refreshFeedbackSignal(
      journeyId: journeyId,
      aboutProfileId: aboutProfileId,
      idempotencyKey:
          'refresh-feedback-$journeyId-${aboutProfileId ?? 'all'}-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not confirm this commute feedback.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> markDriverEnRoute(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markDriverEnRoute(
      journeyId: journeyId,
      idempotencyKey:
          'driver-enroute-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark heading to pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: DateTime.now(),
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: true,
          driverArrivedAtPickup: false,
          driverUnderwayToWorksite: false,
          driverArrivedAtWorksite: false,
          canMarkDriverEnRoute: false,
          canMarkDriverArrived: true,
          canMarkJourneyUnderway: true,
          canMarkArrivedAtWorksite: true,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Driver has marked heading to the agreed pickup. Arrival window is still the Circle plan, not live traffic ETA.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markDriverDelayed(String journeyId, int minutes) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markDriverDelayed(
      journeyId: journeyId,
      minutes: minutes,
      idempotencyKey:
          'driver-delayed-$journeyId-$minutes-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark running late.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final delayLabel = 'Running about $minutes minutes late';
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: DateTime.now(),
          driverDelayMinutes: minutes,
          driverDelayed: true,
          canMarkDriverDelayed: true,
          canClearDriverDelayed: true,
          driverDelayLabel: delayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Driver marked ${delayLabel.toLowerCase()}. Planned times are still the Circle timetable, not live traffic ETA.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> clearDriverDelayed(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearDriverDelayed(
      journeyId: journeyId,
      idempotencyKey:
          'clear-driver-delay-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear running-late estimate.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: null,
          driverDelayMinutes: null,
          driverDelayed: false,
          canMarkDriverDelayed: true,
          canClearDriverDelayed: false,
          driverDelayLabel: null,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Times are the Circle plan for this journey, not live traffic ETA. Live map tracking comes later.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markPassengerDelayed(String journeyId, int minutes) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markPassengerDelayed(
      journeyId: journeyId,
      minutes: minutes,
      idempotencyKey:
          'passenger-delayed-$journeyId-$minutes-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark late to pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final delayLabel = 'Running about $minutes minutes late to pickup';
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedByMe
              ? card.passengerDelayedCount
              : card.passengerDelayedCount + 1,
          passengerDelayedByMe: true,
          passengerDelayMinutes: minutes,
          passengerDelayLabel: delayLabel,
          passengerDelaySummaryLabel: delayLabel,
          canMarkPassengerDelayed: false,
          canClearPassengerDelayed: true,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              '$delayLabel. Planned times are still the Circle timetable, not live traffic ETA.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> clearPassengerDelayed(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearPassengerDelayed(
      journeyId: journeyId,
      idempotencyKey:
          'clear-passenger-delay-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear late-to-pickup estimate.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedByMe
              ? (card.passengerDelayedCount > 0
                  ? card.passengerDelayedCount - 1
                  : 0)
              : card.passengerDelayedCount,
          passengerDelayedByMe: false,
          passengerDelayMinutes: null,
          passengerDelayLabel: null,
          passengerDelaySummaryLabel: null,
          canMarkPassengerDelayed: true,
          canClearPassengerDelayed: false,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: card.timingNote,
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> skipToday(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.skipToday(
      journeyId: journeyId,
      idempotencyKey:
          'skip-today-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not skip this pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: false,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: false,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: false,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedByMe
              ? (card.passengerDelayedCount > 0
                  ? card.passengerDelayedCount - 1
                  : 0)
              : card.passengerDelayedCount,
          passengerDelayedByMe: false,
          passengerDelayMinutes: null,
          passengerDelayLabel: null,
          passengerDelaySummaryLabel: null,
          canMarkPassengerDelayed: false,
          canClearPassengerDelayed: false,
          skippedTodayCount: card.skippedTodayByMe
              ? card.skippedTodayCount
              : card.skippedTodayCount + 1,
          skippedTodayByMe: true,
          canSkipToday: false,
          canClearSkipToday: true,
          skippedTodayMembers: card.skippedTodayMembers,
          skippedTodayLabel: card.skippedTodayByMe
              ? card.skippedTodayLabel
              : (card.skippedTodayLabel == null
                  ? 'You cannot make this pickup'
                  : '${card.skippedTodayLabel} · including you'),
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: card.timingNote,
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> clearSkipToday(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearSkipToday(
      journeyId: journeyId,
      idempotencyKey:
          'clear-skip-today-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear this pickup skip.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      final nextCount = card.skippedTodayByMe && card.skippedTodayCount > 0
          ? card.skippedTodayCount - 1
          : card.skippedTodayCount;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: nextCount,
          skippedTodayByMe: false,
          canSkipToday: true,
          canClearSkipToday: false,
          skippedTodayMembers: card.skippedTodayMembers
              .where((member) => member.profileId != state.profile?.id)
              .toList(),
          skippedTodayLabel: nextCount > 0 ? card.skippedTodayLabel : null,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: card.timingNote,
          summaryCopy: card.summaryCopy,
          pickupRecognitionNote: card.pickupRecognitionNote,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markDriverArrivedAtPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markDriverArrivedAtPickup(
      journeyId: journeyId,
      idempotencyKey:
          'driver-arrived-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark arrival at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final now = DateTime.now();
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt ?? now,
          driverArrivedAtPickupAt: now,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: false,
          driverArrivedAtPickup: true,
          driverUnderwayToWorksite: false,
          driverArrivedAtWorksite: false,
          canMarkDriverEnRoute: false,
          canMarkDriverArrived: false,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: true,
          canMarkArrivedAtWorksite: true,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Driver has marked arrival at the agreed pickup. Worksite arrival is still the Circle plan, not live traffic ETA.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markDriverReadyToBoard(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markDriverReadyToBoard(
      journeyId: journeyId,
      idempotencyKey:
          'ready-board-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark ready for boarding.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearDriverReadyToBoard(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearDriverReadyToBoard(
      journeyId: journeyId,
      idempotencyKey:
          'clear-ready-board-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear ready for boarding.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> markDriverLastCall(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markDriverLastCall(
      journeyId: journeyId,
      idempotencyKey:
          'last-call-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not send last call at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final now = DateTime.now();
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          pickupRecognitionNote: card.pickupRecognitionNote,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          waitingAtPickupMembers: card.waitingAtPickupMembers,
          waitingAtPickupLabel: card.waitingAtPickupLabel,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          walkingToPickupMembers: card.walkingToPickupMembers,
          walkingToPickupLabel: card.walkingToPickupLabel,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          boardedMembers: card.boardedMembers,
          boardedLabel: card.boardedLabel,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt ?? now,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt ?? now,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt ?? now,
          driverLookingAtPickup: true,
          driverLastCallAt: now,
          driverLastCall: true,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: true,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: false,
          canMarkDriverArrived: false,
          canMarkDriverLooking: false,
          canMarkDriverLastCall: false,
          canClearDriverLastCall: true,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          canClearSkipToday: card.canClearSkipToday,
          skippedTodayMembers: card.skippedTodayMembers,
          skippedTodayLabel: card.skippedTodayLabel,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Driver has given last call at the agreed pickup. Board now if you are travelling. This is a manual signal, not live GPS.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> clearDriverLastCall(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearDriverLastCall(
      journeyId: journeyId,
      idempotencyKey:
          'clear-last-call-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear last call at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      final looking = card.driverLookingAtPickup;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          pickupRecognitionNote: card.pickupRecognitionNote,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          waitingAtPickupMembers: card.waitingAtPickupMembers,
          waitingAtPickupLabel: card.waitingAtPickupLabel,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          walkingToPickupMembers: card.walkingToPickupMembers,
          walkingToPickupLabel: card.walkingToPickupLabel,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          boardedMembers: card.boardedMembers,
          boardedLabel: card.boardedLabel,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: looking,
          driverLastCallAt: null,
          driverLastCall: false,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkDriverLastCall: true,
          canClearDriverLastCall: false,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          canClearSkipToday: card.canClearSkipToday,
          skippedTodayMembers: card.skippedTodayMembers,
          skippedTodayLabel: card.skippedTodayLabel,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: looking
              ? 'Driver is looking for you at the agreed pickup. This is a manual signal, not live GPS.'
              : 'Times are the Circle plan for this journey, not live traffic ETA. Live map tracking comes later.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markDriverLookingAtPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markDriverLookingAtPickup(
      journeyId: journeyId,
      idempotencyKey:
          'looking-pickup-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark looking at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt ?? DateTime.now(),
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt ?? DateTime.now(),
          driverLookingAtPickupAt: DateTime.now(),
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: true,
          driverArrivedAtPickup: true,
          driverLookingAtPickup: true,
          driverUnderwayToWorksite: false,
          driverArrivedAtWorksite: false,
          canMarkDriverEnRoute: false,
          canMarkDriverArrived: false,
          canMarkDriverLooking: false,
          canClearDriverLooking: true,
          canMarkDriverLastCall: card.canMarkDriverLastCall,
          canClearDriverLastCall: card.canClearDriverLastCall,
          canMarkJourneyUnderway: true,
          canMarkArrivedAtWorksite: true,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          passengerDelayedMembers: card.passengerDelayedMembers,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          canClearSkipToday: card.canClearSkipToday,
          skippedTodayMembers: card.skippedTodayMembers,
          skippedTodayLabel: card.skippedTodayLabel,
          expectedAtPickupCount: card.expectedAtPickupCount,
          expectedAtPickupByMe: card.expectedAtPickupByMe,
          expectedAtPickupMembers: card.expectedAtPickupMembers,
          expectedAtPickupLabel: card.expectedAtPickupLabel,
          pickupRecognitionNote: card.pickupRecognitionNote,
          waitingAtPickupMembers: card.waitingAtPickupMembers,
          waitingAtPickupLabel: card.waitingAtPickupLabel,
          walkingToPickupMembers: card.walkingToPickupMembers,
          walkingToPickupLabel: card.walkingToPickupLabel,
          boardedMembers: card.boardedMembers,
          boardedLabel: card.boardedLabel,
          driverLastCallAt: card.driverLastCallAt,
          driverLastCall: card.driverLastCall,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Driver is looking for a colleague at the agreed pickup. This is a manual signal, not live GPS.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> clearDriverEnRoute(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearDriverEnRoute(
      journeyId: journeyId,
      idempotencyKey:
          'clear-enroute-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear heading to pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearDriverArrivedAtPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearDriverArrivedAtPickup(
      journeyId: journeyId,
      idempotencyKey:
          'clear-arrived-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear arrived at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearJourneyUnderway(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearJourneyUnderway(
      journeyId: journeyId,
      idempotencyKey:
          'clear-underway-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear commute underway.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearArrivedAtWorksite(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearArrivedAtWorksite(
      journeyId: journeyId,
      idempotencyKey:
          'clear-worksite-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear arrived at worksite.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearDriverLookingAtPickup(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearDriverLookingAtPickup(
      journeyId: journeyId,
      idempotencyKey:
          'clear-looking-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear looking at pickup.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          pickupRecognitionNote: card.pickupRecognitionNote,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          waitingAtPickupMembers: card.waitingAtPickupMembers,
          waitingAtPickupLabel: card.waitingAtPickupLabel,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          walkingToPickupMembers: card.walkingToPickupMembers,
          walkingToPickupLabel: card.walkingToPickupLabel,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          boardedMembers: card.boardedMembers,
          boardedLabel: card.boardedLabel,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverLookingAtPickupAt: null,
          driverLookingAtPickup: false,
          driverLastCallAt: card.driverLastCallAt,
          driverLastCall: card.driverLastCall,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          canMarkDriverLooking: true,
          canClearDriverLooking: false,
          canMarkDriverLastCall: card.canMarkDriverLastCall,
          canClearDriverLastCall: card.canClearDriverLastCall,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          passengerDelayedMembers: card.passengerDelayedMembers,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          canClearSkipToday: card.canClearSkipToday,
          skippedTodayMembers: card.skippedTodayMembers,
          skippedTodayLabel: card.skippedTodayLabel,
          expectedAtPickupCount: card.expectedAtPickupCount,
          expectedAtPickupByMe: card.expectedAtPickupByMe,
          expectedAtPickupMembers: card.expectedAtPickupMembers,
          expectedAtPickupLabel: card.expectedAtPickupLabel,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Times are the Circle plan for this journey, not live traffic ETA. Live map tracking comes later.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> markJourneyUnderway(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markJourneyUnderway(
      journeyId: journeyId,
      idempotencyKey:
          'journey-underway-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark commute underway.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final now = DateTime.now();
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt ?? now,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt ?? now,
          driverUnderwayToWorksiteAt: now,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: false,
          driverArrivedAtPickup: false,
          driverUnderwayToWorksite: true,
          driverArrivedAtWorksite: false,
          canMarkDriverEnRoute: false,
          canMarkDriverArrived: false,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: false,
          canMarkArrivedAtWorksite: true,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Commute to worksite is underway. Planned worksite arrival is still the Circle timetable, not live traffic ETA.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> submitCommuteFeedback({
    required String journeyId,
    required String aboutProfileId,
    required List<String> tags,
  }) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.submitCommuteFeedback(
      journeyId: journeyId,
      aboutProfileId: aboutProfileId,
      tags: tags,
      idempotencyKey:
          'commute-feedback-$journeyId-$aboutProfileId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not submit commute feedback.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      final targets = card.feedbackTargets
          .map(
            (target) => target.profileId == aboutProfileId
                ? CommuteFeedbackTarget(
                    profileId: target.profileId,
                    firstName: target.firstName,
                    alreadySubmitted: true,
                    submittedAt: DateTime.now().toUtc(),
                    submittedAgeLabel: 'just now',
                    submittedMayBeStale: false,
                    suggestRefreshStale: false,
                    canClear: true,
                    canChangeTags: true,
                    tags: tags,
                    tagLabels: card.feedbackTagOptions
                        .where((option) => tags.contains(option.id))
                        .map((option) => option.label)
                        .toList(),
                  )
                : target,
          )
          .toList();
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt,
          driverArrivedAtWorksiteAt: card.driverArrivedAtWorksiteAt,
          driverEnRouteToPickup: card.driverEnRouteToPickup,
          driverArrivedAtPickup: card.driverArrivedAtPickup,
          driverUnderwayToWorksite: card.driverUnderwayToWorksite,
          driverArrivedAtWorksite: card.driverArrivedAtWorksite,
          canMarkDriverEnRoute: card.canMarkDriverEnRoute,
          canMarkDriverArrived: card.canMarkDriverArrived,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: card.canMarkJourneyUnderway,
          canMarkArrivedAtWorksite: card.canMarkArrivedAtWorksite,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: card.canMarkDriverDelayed,
          canClearDriverDelayed: card.canClearDriverDelayed,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: targets,
          canLeaveFeedback: targets.any((target) => !target.alreadySubmitted),
          canClearFeedback: targets.any((target) => target.alreadySubmitted),
          canChangeFeedback: targets.any((target) => target.alreadySubmitted),
          feedbackTagOptions: card.feedbackTagOptions,
          progressPhase: card.progressPhase,
          progressLabel: card.progressLabel,
          lastRefreshedLabel: card.lastRefreshedLabel,
          progressStaleHint: card.progressStaleHint,
          suggestRefreshStaleSignal: card.suggestRefreshStaleSignal,
          suggestRefreshStaleSignalLabel: card.suggestRefreshStaleSignalLabel,
          suggestRefreshStaleReadiness: card.suggestRefreshStaleReadiness,
          suggestRefreshStaleReadinessLabel: card.suggestRefreshStaleReadinessLabel,
          suggestRefreshStaleWalkingToPickup: card.suggestRefreshStaleWalkingToPickup,
          suggestRefreshStaleWaitingAtPickup: card.suggestRefreshStaleWaitingAtPickup,
          suggestRefreshStaleSpottedVehicle: card.suggestRefreshStaleSpottedVehicle,
          suggestRefreshStaleBoarded: card.suggestRefreshStaleBoarded,
          suggestRefreshStaleDriverDelayed: card.suggestRefreshStaleDriverDelayed,
          suggestRefreshStalePassengerDelayed: card.suggestRefreshStalePassengerDelayed,
          suggestRefreshStaleDelayLabel: card.suggestRefreshStaleDelayLabel,
          suggestRefreshStaleSkipToday: card.suggestRefreshStaleSkipToday,
          suggestRefreshStaleSkipTodayLabel: card.suggestRefreshStaleSkipTodayLabel,
          suggestRefreshStaleMeetingPointAck: card.suggestRefreshStaleMeetingPointAck,
          suggestRefreshStaleMeetingPointAckLabel: card.suggestRefreshStaleMeetingPointAckLabel,
          suggestRefreshStaleThanks: card.suggestRefreshStaleThanks,
          suggestRefreshStaleThanksLabel: card.suggestRefreshStaleThanksLabel,
          suggestRefreshStaleFeedback: card.suggestRefreshStaleFeedback,
          suggestRefreshStaleFeedbackLabel: card.suggestRefreshStaleFeedbackLabel,
          progressSteps: card.progressSteps,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote: card.timingNote,
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  Future<void> thankDriver(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.thankDriver(
      journeyId: journeyId,
      idempotencyKey:
          'passenger-thanks-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'Could not thank the driver.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearThanks(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearThanks(
      journeyId: journeyId,
      idempotencyKey:
          'clear-thanks-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'Could not clear thank-you.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearFeedback({
    required String journeyId,
    String? aboutProfileId,
  }) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearFeedback(
      journeyId: journeyId,
      aboutProfileId: aboutProfileId,
      idempotencyKey:
          'clear-feedback-$journeyId-${aboutProfileId ?? 'all'}-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear this commute feedback.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> markJourneyComplete(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markJourneyComplete(
      journeyId: journeyId,
      idempotencyKey:
          'journey-complete-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark this commute complete.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> clearJourneyComplete(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.clearJourneyComplete(
      journeyId: journeyId,
      idempotencyKey:
          'clear-complete-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not clear commute complete.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
    }
  }

  Future<void> markArrivedAtWorksite(String journeyId) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final result = await journeyRepo.markArrivedAtWorksite(
      journeyId: journeyId,
      idempotencyKey:
          'arrived-worksite-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
    );
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Could not mark arrival at worksite.',
      );
      return;
    }
    final journeys = await journeyRepo.getJourneys();
    if (!journeys.hasError && journeys.value != null) {
      await _setAndPersist(state.copyWith(journeys: journeys.value!));
      return;
    }
    final now = DateTime.now();
    final optimistic = state.journeys.map((journey) {
      if (journey.id != journeyId) return journey;
      final card = journey.tripCard;
      if (card == null) return journey;
      return journey.copyWith(
        tripCard: JourneyTripCard(
          meetingPointLabel: card.meetingPointLabel,
          meetingPlaceId: card.meetingPlaceId,
          meetingPlaceApproxLatitude: card.meetingPlaceApproxLatitude,
          meetingPlaceApproxLongitude: card.meetingPlaceApproxLongitude,
          meetingPointAcknowledgedCount: card.meetingPointAcknowledgedCount,
          meetingPointAcknowledgedByMe: card.meetingPointAcknowledgedByMe,
          waitingAtPickupCount: card.waitingAtPickupCount,
          waitingAtPickupByMe: card.waitingAtPickupByMe,
          canMarkWaitingAtPickup: card.canMarkWaitingAtPickup,
          walkingToPickupCount: card.walkingToPickupCount,
          walkingToPickupByMe: card.walkingToPickupByMe,
          canMarkWalkingToPickup: card.canMarkWalkingToPickup,
          boardedCount: card.boardedCount,
          boardedByMe: card.boardedByMe,
          canMarkBoarded: card.canMarkBoarded,
          seatCapacity: card.seatCapacity,
          confirmedCount: card.confirmedCount,
          seatFillLabel: card.seatFillLabel,
          driverDepartedForPickupAt: card.driverDepartedForPickupAt ?? now,
          driverArrivedAtPickupAt: card.driverArrivedAtPickupAt ?? now,
          driverUnderwayToWorksiteAt: card.driverUnderwayToWorksiteAt ?? now,
          driverArrivedAtWorksiteAt: now,
          driverEnRouteToPickup: false,
          driverArrivedAtPickup: false,
          driverUnderwayToWorksite: false,
          driverArrivedAtWorksite: true,
          canMarkDriverEnRoute: false,
          canMarkDriverArrived: false,
          driverLookingAtPickupAt: card.driverLookingAtPickupAt,
          driverLookingAtPickup: card.driverLookingAtPickup,
          canMarkDriverLooking: card.canMarkDriverLooking,
          canMarkJourneyUnderway: false,
          canMarkArrivedAtWorksite: false,
          driverDelayedAt: card.driverDelayedAt,
          driverDelayMinutes: card.driverDelayMinutes,
          driverDelayed: card.driverDelayed,
          canMarkDriverDelayed: false,
          canClearDriverDelayed: false,
          driverDelayLabel: card.driverDelayLabel,
          passengerDelayedCount: card.passengerDelayedCount,
          passengerDelayedByMe: card.passengerDelayedByMe,
          passengerDelayMinutes: card.passengerDelayMinutes,
          passengerDelayLabel: card.passengerDelayLabel,
          passengerDelaySummaryLabel: card.passengerDelaySummaryLabel,
          canMarkPassengerDelayed: card.canMarkPassengerDelayed,
          canClearPassengerDelayed: card.canClearPassengerDelayed,
          skippedTodayCount: card.skippedTodayCount,
          skippedTodayByMe: card.skippedTodayByMe,
          canSkipToday: card.canSkipToday,
          feedbackTargets: card.feedbackTargets,
          canLeaveFeedback: card.canLeaveFeedback,
          canClearFeedback: card.canClearFeedback,
          canChangeFeedback: card.canChangeFeedback,
          feedbackTagOptions: card.feedbackTagOptions,
          departureWindow: card.departureWindow,
          plannedPickupLabel: card.plannedPickupLabel,
          plannedDestinationLabel: card.plannedDestinationLabel,
          vehicleSummary: card.vehicleSummary,
          vehicleColour: card.vehicleColour,
          vehicleRegistration: card.vehicleRegistration,
          vehicleDisplay: card.vehicleDisplay,
          driverFirstName: card.driverFirstName,
          worksiteName: card.worksiteName,
          workplaceName: card.workplaceName,
          worksiteApproxLatitude: card.worksiteApproxLatitude,
          worksiteApproxLongitude: card.worksiteApproxLongitude,
          timingNote:
              'Driver has marked arrival at worksite. This is a manual signal, not live GPS confirmation.',
          summaryCopy: card.summaryCopy,
        ),
      );
    }).toList();
    await _setAndPersist(state.copyWith(journeys: optimistic));
  }

  /// Whether this device already has a saved map-framing place.
  bool hasSavedPreferredCity() {
    return ref.read(preferredCityPrefsProvider).hasSavedCity;
  }

  /// Preferred map-framing place for this device.
  ///
  /// Falls back to the Birmingham pilot city only when location is unavailable
  /// and the user has not saved a place yet.
  WorldCity loadPreferredCity() {
    final saved = ref.read(preferredCityPrefsProvider).load();
    if (saved != null) return saved;
    return findLocalWorldCityById(defaultWorldCityId) ?? localWorldCities.first;
  }

  /// Saves the preferred map city.
  ///
  /// Returns an undo payload when the preferred city id changed, so callers can
  /// switch back and restore any cleared local map state.
  Future<PreferredCityChangeUndo?> savePreferredCity(
    WorldCity city, {
    bool clearLocalMapState = true,
  }) async {
    final previous = loadPreferredCity();
    await ref.read(preferredCityPrefsProvider).save(city);
    final shouldClear = clearLocalMapState &&
        shouldClearPersistedMapCameraOnPreferredCityChange(
          previousCityId: previous.id,
          nextCityId: city.id,
        );
    PreferredCityChangeUndo? undo;
    if (shouldClear) {
      final filterPrefs = ref.read(landmarkFilterPrefsProvider);
      final cameraPrefs = ref.read(mapCameraPrefsProvider);
      final snapshot = clearedCityMapLocalState(
        cityId: city.id,
        filterQuery: filterPrefs.load(city.id),
        camera: cameraPrefs.load(city.id),
      );
      await cameraPrefs.clear(city.id);
      await filterPrefs.clear(city.id);
      undo = preferredCityChangeUndo(
        previousCity: previous,
        clearedLocalMapState: snapshot,
      );
    }
    ref.read(preferredCityRevisionProvider.notifier).bump();
    return undo;
  }

  /// Restores city-map local state cleared by [savePreferredCity].
  Future<void> restoreClearedCityMapLocalState(
    ClearedCityMapLocalState snapshot,
  ) async {
    final cityId = snapshot.cityId.trim();
    if (cityId.isEmpty) return;
    final filter = snapshot.filterQuery.trim();
    if (filter.isNotEmpty) {
      await ref.read(landmarkFilterPrefsProvider).save(
            cityId: cityId,
            query: filter,
          );
    }
    final camera = snapshot.camera;
    if (camera != null) {
      await ref.read(mapCameraPrefsProvider).save(
            cityId: cityId,
            camera: camera,
          );
    }
  }

  /// Switches back to the previous preferred city and restores cleared state.
  Future<void> undoPreferredCityChange(PreferredCityChangeUndo undo) async {
    await savePreferredCity(
      undo.previousCity,
      clearLocalMapState: false,
    );
    await restoreClearedCityMapLocalState(undo.clearedLocalMapState);
  }

  /// Curated worldwide cities for map framing.
  Future<List<WorldCity>> searchWorldCities({
    String query = '',
    String? countryCode,
    int limit = 50,
  }) async {
    final cappedLimit = limit.clamp(1, 80);
    List<WorldCity> filterLocal() {
      final needle = query.trim().toLowerCase();
      final country = countryCode?.trim().toUpperCase() ?? '';
      var catalog = localWorldCities.toList();
      if (country.isNotEmpty) {
        catalog = catalog.where((city) => city.countryCode == country).toList();
      }
      if (needle.isEmpty) {
        catalog.sort((a, b) => a.name.compareTo(b.name));
        return catalog.take(cappedLimit).toList();
      }
      return catalog
          .where(
            (city) =>
                city.name.toLowerCase().contains(needle) ||
                city.countryName.toLowerCase().contains(needle) ||
                city.countryCode.toLowerCase().contains(needle),
          )
          .take(cappedLimit)
          .toList();
    }

    if (!ref.read(backendModeEnabledProvider)) {
      return filterLocal();
    }
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>(
            '/places/cities',
            queryParameters: {
              if (query.trim().isNotEmpty) 'q': query.trim(),
              if (countryCode != null && countryCode.trim().isNotEmpty)
                'country': countryCode.trim().toUpperCase(),
              'limit': cappedLimit,
            },
          );
      final cities = (response.data?['cities'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(WorldCity.fromJson)
          .where((city) => city.id.isNotEmpty && city.name.isNotEmpty)
          .toList();
      if (cities.isNotEmpty) return cities;
    } on DioException {
      // Fall through to the local catalogue when the seam is unavailable.
    }
    return filterLocal();
  }

  /// Nearest curated city centre from approximate device coordinates.
  Future<WorldCity?> nearestWorldCity({
    required double latitude,
    required double longitude,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) {
      WorldCity? best;
      var bestDistance = double.infinity;
      for (final city in localWorldCities) {
        final dLat = city.latitude - latitude;
        final dLng = city.longitude - longitude;
        final distance = dLat * dLat + dLng * dLng;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = city;
        }
      }
      return best;
    }
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>(
            '/places/cities/nearest',
            queryParameters: {
              'lat': latitude.toString(),
              'lng': longitude.toString(),
            },
          );
      final raw = response.data?['city'];
      if (raw is Map<String, dynamic>) {
        final city = WorldCity.fromJson(raw);
        if (city.id.isNotEmpty) return city;
      }
    } on DioException {
      // Fall through to local nearest-city estimate.
    }
    WorldCity? best;
    var bestDistance = double.infinity;
    for (final city in localWorldCities) {
      final dLat = city.latitude - latitude;
      final dLng = city.longitude - longitude;
      final distance = dLat * dLat + dLng * dLng;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = city;
      }
    }
    return best;
  }

  /// Journey-only opt-in approximate peer location pins (coarsened, not home GPS).
  Future<JourneyLocationShares> loadJourneyLocationShares(String journeyId) async {
    if (!ref.read(backendModeEnabledProvider)) {
      return const JourneyLocationShares(sharingByMe: false, pins: []);
    }
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/journeys/$journeyId/location-shares');
      final data = response.data;
      if (data is Map<String, dynamic>) {
        return JourneyLocationShares.fromJson(data);
      }
    } on DioException catch (error) {
      state = state.copyWith(errorMessage: handleDioError(error));
    }
    return const JourneyLocationShares(sharingByMe: false, pins: []);
  }

  /// One-shot device fix for journey share or city framing (not continuous tracking).
  Future<DeviceLocationResult> readDeviceLocationFix() {
    return ref.read(deviceLocationServiceProvider).readCurrentFix();
  }

  /// Foreground location updates while the map is open.
  Stream<DeviceLocationFix> watchDeviceLocationFixes() {
    return ref.read(deviceLocationServiceProvider).watchFixes();
  }

  /// Resolve town, city and country from approximate coordinates.
  Future<WorldCity> resolvePlaceFromCoordinates({
    required double latitude,
    required double longitude,
  }) async {
    WorldCity? backendPlace;
    if (ref.read(backendModeEnabledProvider)) {
      try {
        final response = await ref
            .read(backendApiClientProvider)
            .get<Map<String, dynamic>>(
              '/places/reverse',
              queryParameters: {
                'lat': latitude.toString(),
                'lng': longitude.toString(),
              },
            );
        final raw = response.data?['place'];
        if (raw is Map<String, dynamic>) {
          final place = WorldCity.fromJson(raw);
          if (place.id.isNotEmpty) backendPlace = place;
        }
      } on DioException {
        // Fall through to the client lookup.
      }
    }
    return ref.read(placeLookupServiceProvider).resolve(
          latitude: latitude,
          longitude: longitude,
          backendPlace: backendPlace,
        );
  }

  /// Prefer a one-shot device fix; fall back to preferred city or meeting-place coords.
  Future<({double latitude, double longitude, bool fromDevice})>
      resolveShareCoordinates({
    double? fallbackLatitude,
    double? fallbackLongitude,
  }) async {
    final device = await readDeviceLocationFix();
    if (device.isOk && device.fix != null) {
      return (
        latitude: device.fix!.latitude,
        longitude: device.fix!.longitude,
        fromDevice: true,
      );
    }
    final city = loadPreferredCity();
    return (
      latitude: fallbackLatitude ?? city.latitude,
      longitude: fallbackLongitude ?? city.longitude,
      fromDevice: false,
    );
  }

  Future<({WorldCity city, PreferredCityChangeUndo? undo})?>
      detectPreferredCityFromDevice() async {
    final device = await readDeviceLocationFix();
    if (!device.isOk || device.fix == null) {
      state = state.copyWith(
        errorMessage: switch (device.failure) {
          DeviceLocationFailure.serviceDisabled =>
            'Turn on location services to detect your city.',
          DeviceLocationFailure.permissionDenied ||
          DeviceLocationFailure.permissionDeniedForever =>
            'Allow location access to detect your city. Exact home addresses are never stored.',
          DeviceLocationFailure.unavailable || null =>
            'Could not read your current location.',
        },
      );
      return null;
    }
    final city = await resolvePlaceFromCoordinates(
      latitude: device.fix!.latitude,
      longitude: device.fix!.longitude,
    );
    final undo = await savePreferredCity(city);
    return (city: city, undo: undo);
  }

  Future<JourneyLocationShares?> shareJourneyLocation({
    required String journeyId,
    required double latitude,
    required double longitude,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) {
      state = state.copyWith(
        errorMessage:
            'Location sharing needs backend mode. Exact home GPS is never stored.',
      );
      return null;
    }
    try {
      await ref.read(backendApiClientProvider).post<Map<String, dynamic>>(
            '/journeys/$journeyId/location-share',
            data: {
              'latitude': latitude,
              'longitude': longitude,
            },
            idempotencyKey:
                'location-share-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
          );
      return await loadJourneyLocationShares(journeyId);
    } on DioException catch (error) {
      state = state.copyWith(
        errorMessage: error.response?.data is Map
            ? (error.response?.data['error'] as String?)
            : 'Could not share approximate location.',
      );
      return null;
    }
  }

  Future<JourneyLocationShares?> clearJourneyLocationShare(String journeyId) async {
    if (!ref.read(backendModeEnabledProvider)) {
      return const JourneyLocationShares(sharingByMe: false, pins: []);
    }
    try {
      await ref.read(backendApiClientProvider).post<Map<String, dynamic>>(
            '/journeys/$journeyId/clear-location-share',
            idempotencyKey:
                'clear-location-share-$journeyId-${DateTime.now().millisecondsSinceEpoch}',
          );
      return await loadJourneyLocationShares(journeyId);
    } on DioException catch (error) {
      state = state.copyWith(
        errorMessage: error.response?.data is Map
            ? (error.response?.data['error'] as String?)
            : 'Could not clear location sharing.',
      );
      return null;
    }
  }

  /// Curated public pickup landmarks worldwide. Live Google/Mapbox search stays deferred.
  Future<List<MeetingPlaceSuggestion>> searchMeetingPlaces({
    String query = '',
    String region = '',
    String? cityId,
    int limit = 40,
  }) async {
    final cappedLimit = limit.clamp(1, 60);
    List<MeetingPlaceSuggestion> filterLocal() {
      final needle = query.trim().toLowerCase();
      final city = cityId?.trim().toLowerCase() ?? '';
      var catalog = localWorldMeetingPlaces.toList();
      if (city.isNotEmpty) {
        catalog = catalog.where((place) => place.cityId == city).toList();
      } else if (region.trim().isNotEmpty) {
        catalog = catalog
            .where((place) => place.region == region.trim().toUpperCase())
            .toList();
      }
      if (needle.isEmpty) return catalog.take(cappedLimit).toList();
      return catalog
          .where(
            (place) =>
                place.label.toLowerCase().contains(needle) ||
                place.locality.toLowerCase().contains(needle),
          )
          .take(cappedLimit)
          .toList();
    }

    if (!ref.read(backendModeEnabledProvider)) {
      return filterLocal();
    }
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>(
            '/places/meeting',
            queryParameters: {
              if (query.trim().isNotEmpty) 'q': query.trim(),
              if (cityId != null && cityId.trim().isNotEmpty)
                'cityId': cityId.trim()
              else if (region.trim().isNotEmpty)
                'region': region.trim().toUpperCase(),
              'limit': cappedLimit,
            },
          );
      final places = (response.data?['places'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(MeetingPlaceSuggestion.fromJson)
          .where((place) => place.label.isNotEmpty)
          .toList();
      if (places.isNotEmpty) return places;
    } on DioException {
      // Fall through to the local catalogue when the seam is unavailable.
    }
    return filterLocal();
  }

  Future<void> cancelJourney(String journeyId, {String? reason}) async {
    final journey = state.journeys
        .where((item) => item.id == journeyId)
        .firstOrNull;
    final profileId = state.profile?.id;
    if (journey == null || profileId == null) return;
    final cancelReason = reason ?? 'Driver cancelled in prototype flow';
    final cancellation = CancellationRecord(
      id: 'cancel-${DateTime.now().microsecondsSinceEpoch}',
      journeyId: journey.id,
      cancelledByProfileId: profileId,
      actor: CancellationActor.driver,
      cancelledAt: DateTime.now(),
      affectedProfileIds: journey.memberIds
          .where((memberId) => memberId != profileId)
          .toList(),
      reason: cancelReason,
    );
    final journeys = state.journeys
        .map(
          (item) => item.id == journeyId
              ? item.copyWith(
                  status: JourneyStatus.cancelled,
                  cancellation: cancellation,
                )
              : item,
        )
        .toList();
    final next = await _withNotification(
      state.copyWith(
        journeys: journeys,
        cancellationHistory: [...state.cancellationHistory, cancellation],
      ),
      type: CommuteNotificationType.cancellation,
      title: 'Journey cancelled',
      body:
          '${cancellation.affectedProfileIds.length} circle members are affected.',
      priority: CommuteNotificationPriority.urgent,
      contextRoute: '/circles/${journey.circleId}',
    );
    await _setAndPersist(next);
    await _syncJourneyWrite(OutboxOperationType.cancelJourney, {
      'journeyId': journeyId,
      'reason': cancelReason,
    });
  }

  Future<void> selectBackupDriver(String journeyId, String profileId) async {
    final selectedJourney = state.journeys
        .where((item) => item.id == journeyId)
        .firstOrNull;
    if (selectedJourney == null) return;
    final journeys = state.journeys
        .map(
          (journey) => journey.id == journeyId
              ? journey.copyWith(
                  status: JourneyStatus.confirmed,
                  backupPlan: journey.backupPlan.copyWith(
                    backupDriverId: profileId,
                  ),
                )
              : journey,
        )
        .toList();
    final next = await _withNotification(
      state.copyWith(journeys: journeys),
      type: CommuteNotificationType.backupDriver,
      title: 'Backup driver selected',
      body: 'A replacement driver has been selected for the commute.',
      priority: CommuteNotificationPriority.actionRequired,
      contextRoute: '/circles/${selectedJourney.circleId}',
    );
    await _setAndPersist(next);
    await _syncJourneyWrite(OutboxOperationType.selectBackup, {
      'journeyId': journeyId,
      'driverProfileId': profileId,
    });
  }

  Future<void> _syncJourneyWrite(
    OutboxOperationType type,
    Map<String, dynamic> payload,
  ) async {
    await _trySyncOrQueue(type, payload);
  }

  Future<void> _queueOutbox(
    OutboxOperationType type,
    Map<String, dynamic> payload, {
    String? idempotencyKey,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return;
    final key =
        idempotencyKey ??
        'outbox-${type.name}-${payload.values.join('-')}-${DateTime.now().microsecondsSinceEpoch}';
    final existing = ref
        .read(offlineOutboxServiceProvider)
        .pending()
        .any((entry) => entry.idempotencyKey == key);
    if (existing) return;
    await ref
        .read(offlineOutboxServiceProvider)
        .enqueue(
          OutboxEntry(
            id: key,
            type: type,
            payload: payload,
            idempotencyKey: key,
            createdAt: DateTime.now(),
          ),
        );
  }

  Future<bool> _trySyncOrQueue(
    OutboxOperationType type,
    Map<String, dynamic> payload, {
    String? idempotencyKey,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return true;
    final key =
        idempotencyKey ??
        'outbox-${type.name}-${payload.values.join('-')}-${DateTime.now().microsecondsSinceEpoch}';
    final outcome = await _dispatchOutbox(type, payload, key);
    if (outcome == OutboxFlushOutcome.flushed) return true;
    if (outcome == OutboxFlushOutcome.discarded) return false;
    await _queueOutbox(type, payload, idempotencyKey: key);
    return false;
  }

  bool _isConnectivityFailure(String? message) =>
      message?.contains('Could not reach the Coleggo server') == true;

  bool _isConflictOrGone(String? message) {
    if (message == null) return false;
    final lower = message.toLowerCase();
    return lower.contains('not found') ||
        lower.contains('already') ||
        lower.contains('conflict') ||
        lower.contains('no longer');
  }

  Future<OutboxFlushOutcome> _dispatchOutbox(
    OutboxOperationType type,
    Map<String, dynamic> payload,
    String idempotencyKey,
  ) async {
    final journeyRepo = ref.read(journeyRepositoryProvider);
    final circleRepo = ref.read(commuteCircleRepositoryProvider);
    final messagingRepo = ref.read(messagingRepositoryProvider);

    switch (type) {
      case OutboxOperationType.confirmAttendance:
        final result = await journeyRepo.confirmAttendance(
          journeyId: payload['journeyId'] as String,
          status: JourneyAttendanceStatus.values.byName(
            payload['status'] as String,
          ),
          idempotencyKey: idempotencyKey,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.cancelJourney:
        final result = await journeyRepo.cancelJourney(
          journeyId: payload['journeyId'] as String,
          reason: payload['reason'] as String,
          idempotencyKey: idempotencyKey,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.selectBackup:
        final result = await journeyRepo.selectBackup(
          journeyId: payload['journeyId'] as String,
          driverProfileId: payload['driverProfileId'] as String,
          idempotencyKey: idempotencyKey,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.nominateBackupDriver:
        final result = await circleRepo.nominateBackupDriver(
          circles: state.circles,
          circleId: payload['circleId'] as String,
          profileId: payload['profileId'] as String,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.sendMessage:
        final circleId = payload['circleId'] as String;
        final body = payload['body'] as String;
        final profileId =
            payload['senderProfileId'] as String? ?? state.profile?.id ?? '';
        final thread = state.messageThreads
            .where((item) => item.contextId == circleId || item.id == circleId)
            .firstOrNull;
        if (thread == null) {
          final opened = await openCircleThread(circleId);
          if (opened == null) {
            _lastOutboxError = null;
            return OutboxFlushOutcome.retry;
          }
        }
        final liveThread = state.messageThreads
            .where((item) => item.contextId == circleId || item.id == circleId)
            .firstOrNull;
        if (liveThread == null) {
          _lastOutboxError = null;
          return OutboxFlushOutcome.retry;
        }
        final result = await messagingRepo.sendMessage(
          thread: liveThread,
          senderProfileId: profileId,
          body: body,
          idempotencyKey: idempotencyKey,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.joinCircle:
        final profile = state.profile;
        final commute = state.commute;
        if (profile == null || commute == null) {
          _lastOutboxError = null;
          return OutboxFlushOutcome.retry;
        }
        final result = await circleRepo.requestToJoin(
          currentRequests: state.commuteRequests,
          requesterProfileId: profile.id,
          circleId: payload['circleId'] as String,
          commute: commute,
          profile: profile,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.pauseCircle:
        final result = await circleRepo.pauseCircle(
          circles: state.circles,
          circleId: payload['circleId'] as String,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.resumeCircle:
        final result = await circleRepo.resumeCircle(
          circles: state.circles,
          circleId: payload['circleId'] as String,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.pauseParticipation:
        final result = await circleRepo.pauseParticipation(
          circles: state.circles,
          circleId: payload['circleId'] as String,
          profileId: payload['profileId'] as String,
          paused: payload['paused'] as bool,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.leaveCircle:
        final result = await circleRepo.leaveCircle(
          circles: state.circles,
          circleId: payload['circleId'] as String,
          profileId: payload['profileId'] as String,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.updateCircleDetails:
        final rawDays = payload['days'] as List?;
        final result = await circleRepo.updateCircleDetails(
          circles: state.circles,
          circleId: payload['circleId'] as String,
          seats: payload['seats'] as int?,
          days: rawDays?.map((day) => (day as num).toInt()).toList(),
          meetingPointLabel: payload['meetingPointLabel'] as String?,
          meetingPlaceId: payload['meetingPlaceId'] as String?,
          pickupRecognitionNote: payload['pickupRecognitionNote'] as String?,
          clearPickupRecognitionNote:
              payload['clearPickupRecognitionNote'] as bool? ?? false,
          departureWindow: payload['departureWindow'] as String?,
          returnDepartureWindow: payload['returnDepartureWindow'] as String?,
          clearReturnRide: payload['clearReturnRide'] as bool? ?? false,
          costShareAgreement: payload['costShareAgreement'] as String?,
          costShareAmountPence: payload['costShareAmountPence'] as int?,
          idempotencyKey: idempotencyKey,
        );
        return _outcomeFromResult(result);
      case OutboxOperationType.applyCostShare:
        final result = await circleRepo.applyCostShare(
          circles: state.circles,
          circleId: payload['circleId'] as String,
          corridorBand: payload['corridorBand'] as String? ?? 'medium',
          clear: payload['clear'] as bool? ?? false,
          idempotencyKey: idempotencyKey,
        );
        return _outcomeFromResult(result);
    }
  }

  OutboxFlushOutcome _outcomeFromResult(RepositoryResult<Object?> result) {
    _lastOutboxError = result.errorMessage;
    if (!result.hasError) return OutboxFlushOutcome.flushed;
    if (_isConflictOrGone(result.errorMessage)) {
      return OutboxFlushOutcome.discarded;
    }
    if (_isConnectivityFailure(result.errorMessage) ||
        isRateLimitedFailure(result.errorMessage)) {
      return OutboxFlushOutcome.retry;
    }
    // Non-retryable domain errors are discarded so the queue cannot stall.
    return OutboxFlushOutcome.discarded;
  }

  void _scheduleOutboxRetry(int seconds) {
    _outboxRetryTimer?.cancel();
    _outboxRetryTimer = Timer(Duration(seconds: seconds), () {
      unawaited(flushOfflineOutbox());
    });
  }

  /// Replay queued domain writes after connectivity returns.
  Future<int> flushOfflineOutbox() async {
    if (!ref.read(backendModeEnabledProvider)) return 0;
    final outbox = ref.read(offlineOutboxServiceProvider);
    var flushed = 0;
    for (final entry in outbox.pending()) {
      _lastOutboxError = null;
      final outcome = await _dispatchOutbox(
        entry.type,
        entry.payload,
        entry.idempotencyKey,
      );
      if (outcome == OutboxFlushOutcome.flushed) {
        await outbox.remove(entry.id);
        flushed += 1;
      } else if (outcome == OutboxFlushOutcome.discarded) {
        await outbox.remove(entry.id);
      } else {
        // Stop hammering shared buckets; schedule a delayed retry after 429s.
        if (isRateLimitedFailure(_lastOutboxError)) {
          _scheduleOutboxRetry(outboxRetryDelaySeconds(_lastOutboxError));
        }
        break;
      }
    }
    if (flushed > 0) {
      await syncFromServer();
    }
    return flushed;
  }

  int pendingOfflineWrites() =>
      ref.read(offlineOutboxServiceProvider).pendingCount();

  List<OutboxEntry> pendingOfflineEntries() =>
      ref.read(offlineOutboxServiceProvider).pending();

  Future<void> discardOfflineEntry(String id) async {
    await ref.read(offlineOutboxServiceProvider).remove(id);
  }

  Future<void> clearOfflineOutbox() async {
    await ref.read(offlineOutboxServiceProvider).clear();
  }

  Future<String?> openCircleThread(String circleId) async {
    final profileId = state.profile?.id;
    if (profileId == null) return null;
    final circle = state.circles
        .where((item) => item.id == circleId)
        .firstOrNull;
    if (circle == null) return null;
    final result = await ref
        .read(messagingRepositoryProvider)
        .getOrCreateCircleThread(
          threads: state.messageThreads,
          circle: circle,
          requesterProfileId: profileId,
        );
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Secure messaging is not available yet.',
      );
      return null;
    }
    final thread = result.value!;
    final threads = [
      ...state.messageThreads.where((item) => item.id != thread.id),
      thread,
    ];
    await _setAndPersist(state.copyWith(messageThreads: threads));
    return thread.id;
  }

  Future<bool> sendThreadMessage(String threadId, String body) async {
    final profileId = state.profile?.id;
    if (profileId == null) return false;
    final thread = state.messageThreads
        .where((item) => item.id == threadId)
        .firstOrNull;
    if (thread == null) return false;
    final result = await ref
        .read(messagingRepositoryProvider)
        .sendMessage(thread: thread, senderProfileId: profileId, body: body);
    if (result.hasError || result.value == null) {
      if (_isConnectivityFailure(result.errorMessage)) {
        await _queueOutbox(OutboxOperationType.sendMessage, {
          'circleId': thread.contextId,
          'body': body,
          'senderProfileId': profileId,
        });
        state = state.copyWith(
          errorMessage:
              'You are offline. The message will send when connectivity returns.',
        );
        return true;
      }
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'Your message was not saved.',
      );
      return false;
    }
    final threads = state.messageThreads
        .map((item) => item.id == threadId ? result.value! : item)
        .toList();
    final next = await _withNotification(
      state.copyWith(messageThreads: threads),
      type: CommuteNotificationType.message,
      title: 'Message saved',
      body: 'Your secure circle message has been stored locally.',
      priority: CommuteNotificationPriority.normal,
      contextRoute: '/messages/$threadId',
    );
    await _setAndPersist(next);
    return true;
  }

  Future<void> markNotificationRead(String notificationId) async {
    final result = await ref
        .read(notificationRepositoryProvider)
        .markRead(
          notifications: state.notifications,
          notificationId: notificationId,
        );
    if (!result.hasError && result.value != null) {
      await _setAndPersist(state.copyWith(notifications: result.value));
    }
  }

  Future<void> markAllNotificationsRead() async {
    final result = await ref
        .read(notificationRepositoryProvider)
        .markAllRead(notifications: state.notifications);
    if (!result.hasError && result.value != null) {
      await _setAndPersist(state.copyWith(notifications: result.value));
    }
  }

  Future<bool> reportThreadMessage({
    required String threadId,
    required String messageId,
    required String reason,
  }) async {
    final profileId = state.profile?.id;
    if (profileId == null) return false;
    final thread = state.messageThreads
        .where((item) => item.id == threadId)
        .firstOrNull;
    final message = thread?.messages
        .where((item) => item.id == messageId)
        .firstOrNull;
    if (thread == null || message == null) return false;
    final result = await ref
        .read(messagingRepositoryProvider)
        .reportMessage(
          thread: thread,
          message: message,
          reporterProfileId: profileId,
          reason: reason,
        );
    if (result.hasError || result.value == null) {
      state = state.copyWith(
        errorMessage: result.errorMessage ?? 'The report was not submitted.',
      );
      return false;
    }
    await _setAndPersist(
      state.copyWith(messageReports: [...state.messageReports, result.value!]),
    );
    return true;
  }

  Future<void> setTheme(AppThemePreference preference) =>
      _setAndPersist(state.copyWith(themePreference: preference));

  Future<void> selectTab(int index) =>
      _setAndPersist(state.copyWith(selectedTab: index));

  Future<void> reset() async {
    await ref.read(commuteRepositoryProvider).clearState();
    state = const AppState();
  }

  /// Clears the session and returns to account sign-in for the selected workplace.
  Future<void> signOut() async {
    if (ref.read(backendModeEnabledProvider)) {
      await ref.read(authRepositoryProvider).logout();
    }
    await _setAndPersist(
      AppState(
        onboardingComplete: state.onboardingComplete,
        selectedWorkplaceId: state.selectedWorkplaceId,
        selectedWorksiteId: state.selectedWorksiteId,
        pendingInvitationCode: state.pendingInvitationCode,
        themePreference: state.themePreference,
      ),
    );
  }

  /// Revokes every server refresh session, then clears this device like [signOut].
  Future<void> signOutEverywhere() async {
    if (ref.read(backendModeEnabledProvider)) {
      await ref.read(authRepositoryProvider).logoutEverywhere();
    } else {
      await ref.read(authRepositoryProvider).logout();
    }
    await _setAndPersist(
      AppState(
        onboardingComplete: state.onboardingComplete,
        selectedWorkplaceId: state.selectedWorkplaceId,
        selectedWorksiteId: state.selectedWorksiteId,
        pendingInvitationCode: state.pendingInvitationCode,
        themePreference: state.themePreference,
      ),
    );
  }

  Future<Map<String, dynamic>?> exportAccountData() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    final result = await ref.read(authRepositoryProvider).exportAccountData();
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Your data export could not be prepared.',
      );
      return null;
    }
    return result.value;
  }

  Future<Map<String, dynamic>?> loadPrivacyStatus() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/auth/privacy-status');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> applyRetentionJob() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>('/jobs/apply-retention');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> loadLegalHoldsPack({
    bool activeOnly = true,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>(
            '/legal-holds?active=${activeOnly ? 'true' : 'false'}',
          );
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<List<Map<String, dynamic>>> loadLegalHolds({
    bool activeOnly = true,
  }) async {
    final pack = await loadLegalHoldsPack(activeOnly: activeOnly);
    return (pack?['holds'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>?> placeLegalHold({
    required String scope,
    String? subjectId,
    required String reason,
  }) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(
            '/legal-holds',
            data: {
              'scope': scope,
              'reason': reason,
              if (scope != 'global' && subjectId != null) 'subjectId': subjectId,
            },
          );
      return response.data?['hold'] as Map<String, dynamic>?;
    } on Object {
      state = state.copyWith(
        errorMessage: 'The legal hold could not be placed.',
      );
      return null;
    }
  }

  Future<bool> releaseLegalHold(String holdId) async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>('/legal-holds/$holdId/release');
      return response.data?['hold'] != null;
    } on Object {
      state = state.copyWith(
        errorMessage: 'The legal hold could not be released.',
      );
      return false;
    }
  }

  Future<Map<String, dynamic>?> loadJobsCatalog() async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .get<Map<String, dynamic>>('/jobs/catalog');
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<Map<String, dynamic>?> runFacilitatorJob(String path) async {
    if (!ref.read(backendModeEnabledProvider)) return null;
    try {
      final response = await ref
          .read(backendApiClientProvider)
          .post<Map<String, dynamic>>(path);
      return response.data;
    } on Object {
      return null;
    }
  }

  Future<bool> deleteAccount() async {
    if (!ref.read(backendModeEnabledProvider)) return false;
    final result = await ref.read(authRepositoryProvider).deleteAccount();
    if (result.hasError) {
      state = state.copyWith(
        errorMessage:
            result.errorMessage ?? 'Your account could not be deleted.',
      );
      return false;
    }
    await reset();
    return true;
  }

  void dismissError() => state = state.copyWith(clearError: true);
}
