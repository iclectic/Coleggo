import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../data/models/app_state.dart';
import '../../data/models/commuter_profile.dart';
import '../../data/models/match_result.dart';
import '../../data/repositories/backend_circle_repository.dart';
import '../../data/repositories/backend_domain_repositories.dart';
import '../../data/repositories/backend_journey_repository.dart';
import '../../data/repositories/backend_messaging_repository.dart';
import '../../data/repositories/backend_request_repository.dart';
import '../../data/repositories/backend_repositories.dart';
import '../../data/repositories/local_repositories.dart';
import '../../data/repositories/repository_interfaces.dart';
import '../../data/services/backend_api_client.dart';
import '../../data/services/client_telemetry_service.dart';
import '../../data/services/local_storage_service.dart';
import '../../data/services/matching_service.dart';
import '../../data/services/offline_outbox_service.dart';
import '../../data/services/device_location_service.dart';
import '../../data/services/place_lookup_service.dart';
import '../../data/services/city_mismatch_dismiss_prefs.dart';
import '../../data/services/landmark_filter_prefs.dart';
import '../../data/services/map_camera_prefs.dart';
import '../../data/services/map_motion_prefs.dart';
import '../../data/services/preferred_city_prefs.dart';
import '../../data/services/token_storage_service.dart';
import 'app_controller.dart';

const _secureStorage = FlutterSecureStorage();
const _useBackend = bool.fromEnvironment('COLEGGO_USE_BACKEND');

final backendModeEnabledProvider = Provider<bool>((ref) => _useBackend);

final sharedPreferencesProvider = Provider<SharedPreferences>(
  (ref) => throw UnimplementedError('SharedPreferences must be overridden'),
);

final storageServiceProvider = Provider(
  (ref) => LocalStorageService(ref.watch(sharedPreferencesProvider)),
);

final offlineOutboxServiceProvider = Provider(
  (ref) => OfflineOutboxService(ref.watch(sharedPreferencesProvider)),
);

final preferredCityPrefsProvider = Provider(
  (ref) => PreferredCityPrefs(ref.watch(sharedPreferencesProvider)),
);

final mapMotionPrefsProvider = Provider(
  (ref) => MapMotionPrefs(ref.watch(sharedPreferencesProvider)),
);

final cityMismatchDismissPrefsProvider = Provider(
  (ref) => CityMismatchDismissPrefs(ref.watch(sharedPreferencesProvider)),
);

final landmarkFilterPrefsProvider = Provider(
  (ref) => LandmarkFilterPrefs(ref.watch(sharedPreferencesProvider)),
);

final mapCameraPrefsProvider = Provider(
  (ref) => MapCameraPrefs(ref.watch(sharedPreferencesProvider)),
);

final deviceLocationServiceProvider = Provider(
  (ref) => DeviceLocationService(),
);

final placeLookupServiceProvider = Provider(
  (ref) => PlaceLookupService(),
);

class PreferredCityRevision extends Notifier<int> {
  @override
  int build() => 0;

  void bump() => state++;
}

/// Bumped when the preferred map city changes so home/profile rebuild.
final preferredCityRevisionProvider =
    NotifierProvider<PreferredCityRevision, int>(PreferredCityRevision.new);

class MapMotionRevision extends Notifier<int> {
  @override
  int build() => 0;

  void bump() => state++;
}

/// Bumped when the reduce-map-motion preference changes.
final mapMotionRevisionProvider =
    NotifierProvider<MapMotionRevision, int>(MapMotionRevision.new);

/// True when the user has opted to reduce city-map pin motion on this device.
final reduceMapMotionProvider = Provider<bool>((ref) {
  ref.watch(mapMotionRevisionProvider);
  return ref.watch(mapMotionPrefsProvider).load();
});

final tokenStorageServiceProvider = Provider(
  (ref) => const TokenStorageService(_secureStorage),
);

final backendApiClientProvider = Provider(
  (ref) => BackendApiClient(
    tokenStorage: ref.watch(tokenStorageServiceProvider),
    baseUrl: const String.fromEnvironment('COLEGGO_API_BASE_URL', defaultValue: 'http://localhost:3000'),
  ),
);

final clientTelemetryServiceProvider = Provider(
  (ref) => ClientTelemetryService(
    ref.watch(backendApiClientProvider),
    ref.watch(sharedPreferencesProvider),
  ),
);

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => BackendAuthRepository(ref.watch(backendApiClientProvider)),
);

final workplaceRepositoryProvider = Provider<WorkplaceRepository>(
  (ref) => _useBackend
      ? BackendWorkplaceRepository(ref.watch(backendApiClientProvider))
      : MockWorkplaceRepository(),
);

final profileRepositoryProvider = Provider<ProfileRepository>(
  (ref) => _useBackend
      ? BackendProfileRepository(ref.watch(backendApiClientProvider))
      : MockProfileRepository(),
);

final matchingServiceProvider = Provider((ref) {
  final workplaces = ref.watch(workplaceRepositoryProvider);
  return MatchingService(corridorFor: workplaces.corridorFor);
});

final commuteRepositoryProvider = Provider<CommuteRepository>(
  (ref) => LocalCommuteRepository(ref.watch(storageServiceProvider)),
);

final matchRepositoryProvider = Provider<MatchRepository>(
  (ref) => _useBackend
      ? BackendMatchRepository(
          ref.watch(backendApiClientProvider),
          fallback: ref.watch(matchingServiceProvider),
        )
      : MockMatchRepository(ref.watch(matchingServiceProvider)),
);

final rideRequestRepositoryProvider = Provider<RideRequestRepository>(
  (ref) => MockRideRequestRepository(),
);

final commuteCircleRepositoryProvider = Provider<CommuteCircleRepository>(
  (ref) => _useBackend
      ? BackendCommuteCircleRepository(ref.watch(backendApiClientProvider))
      : MockCommuteCircleRepository(),
);

final journeyRepositoryProvider = Provider<JourneyRepository>(
  (ref) => _useBackend
      ? BackendJourneyRepository(ref.watch(backendApiClientProvider))
      : MockJourneyRepository(),
);

final reliabilityRepositoryProvider = Provider<ReliabilityRepository>(
  (ref) => _useBackend
      ? BackendReliabilityRepository(ref.watch(backendApiClientProvider))
      : MockReliabilityRepository(),
);

final workplaceVerificationRepositoryProvider =
    Provider<WorkplaceVerificationRepository>(
      (ref) => _useBackend
          ? BackendWorkplaceVerificationRepository(
              ref.watch(backendApiClientProvider),
            )
          : MockWorkplaceVerificationRepository(),
    );

final commuteRequestRepositoryProvider = Provider<CommuteRequestRepository>(
  (ref) => _useBackend
      ? BackendCommuteRequestRepository(ref.watch(backendApiClientProvider))
      : MockCommuteRequestRepository(),
);

final messagingRepositoryProvider = Provider<MessagingRepository>(
  (ref) => _useBackend
      ? BackendMessagingRepository(ref.watch(backendApiClientProvider))
      : MockMessagingRepository(),
);

final notificationRepositoryProvider = Provider<NotificationRepository>(
  (ref) => _useBackend
      ? BackendNotificationRepository(ref.watch(backendApiClientProvider))
      : MockNotificationRepository(),
);

final appControllerProvider = NotifierProvider<AppController, AppState>(
  AppController.new,
);

final matchesProvider = Provider<List<MatchResult>>((ref) {
  final profile = ref.watch(appControllerProvider).profile;
  if (profile == null) return const [];
  return ref.watch(matchRepositoryProvider).getMatches(profile);
});

final commuterProvider = Provider.family<CommuterProfile, String>(
  (ref, id) => ref.watch(profileRepositoryProvider).getById(id),
);
