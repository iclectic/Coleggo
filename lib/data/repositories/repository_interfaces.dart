import '../models/app_state.dart';
import '../models/commute.dart';
import '../models/commute_circle.dart';
import '../models/commute_request.dart';
import '../models/commuter_profile.dart';
import '../models/journey.dart';
import '../models/message_thread.dart';
import '../models/notification_record.dart';
import '../models/match_result.dart';
import '../models/recent_journey.dart';
import '../models/recent_journey_page.dart';
import '../models/reliability_profile.dart';
import '../models/ride_request.dart';
import '../models/workplace.dart';
import '../models/workplace_verification.dart';

class RepositoryResult<T> {
  const RepositoryResult.data(this.value) : errorMessage = null;
  const RepositoryResult.failure(this.errorMessage) : value = null;

  final T? value;
  final String? errorMessage;

  bool get hasError => errorMessage != null;
}

class AuthUser {
  const AuthUser({required this.id, required this.email, this.profile});
  final String id;
  final String email;
  final CommuterProfile? profile;
}

abstract interface class AuthRepository {
  Future<RepositoryResult<AuthUser>> register({
    required String email,
    required String password,
    required String firstName,
    required String initials,
    required String worksiteId,
    required String homeArea,
    required String corridor,
    required Set<int> days,
    required int arrivalMinutes,
    required int departureMinutes,
    required CommuteRole role,
    int availableSeats,
    String? vehicleSummary,
    String? vehicleColour,
    String? vehicleRegistration,
  });
  Future<RepositoryResult<AuthUser>> login(String email, String password);
  Future<RepositoryResult<String>> beginOidcLogin({String state = 'coleggo'});
  Future<RepositoryResult<AuthUser>> completeOidcLogin({
    required String code,
    String? worksiteId,
  });
  Future<RepositoryResult<Map<String, dynamic>>> loadSocialOauthStatus();
  Future<RepositoryResult<String>> beginSocialLogin({
    required String provider,
    String state = 'coleggo',
  });
  Future<RepositoryResult<AuthUser>> completeSocialLogin({
    required String provider,
    required String code,
    String? worksiteId,
  });
  Future<RepositoryResult<void>> linkSocialProvider({
    required String provider,
    required String code,
  });
  Future<RepositoryResult<void>> unlinkSocialProvider({
    required String provider,
  });
  Future<RepositoryResult<Map<String, dynamic>>> loadSignInMethods();
  Future<RepositoryResult<void>> setPassword({
    required String password,
    String? currentPassword,
  });
  Future<RepositoryResult<List<Map<String, dynamic>>>> listSocialIdentities();
  Future<RepositoryResult<AuthUser>> registerAccount({
    required String email,
    required String password,
    required String firstName,
    required String worksiteId,
    String? invitationCode,
  });
  Future<RepositoryResult<AuthUser>> currentUser();
  Future<RepositoryResult<bool>> verifyWorkplaceEmail(
    String email,
    String code,
  );
  Future<RepositoryResult<AuthUser>> migrateLocalState(AppState localState);
  Future<RepositoryResult<Map<String, dynamic>>> exportAccountData();
  Future<RepositoryResult<void>> deleteAccount();
  Future<void> logout();
  Future<void> logoutEverywhere();
}

abstract interface class WorkplaceRepository {
  List<Workplace> getWorkplaces();
  Workplace? findWorkplace(String id);
  Worksite? findWorksite(String id);
  List<String> getHomeAreas();
  String corridorFor(String homeArea);
}

abstract interface class ProfileRepository {
  List<CommuterProfile> getCommuters();
  CommuterProfile getById(String id);
}

abstract interface class CommuteRepository {
  Future<AppState> loadState();
  Future<void> saveState(AppState state);
  Future<void> clearState();
  Commute createFor(CommuterProfile profile);
}

abstract interface class MatchRepository {
  List<MatchResult> getMatches(CommuterProfile profile);
  MatchResult getMatch(CommuterProfile profile, String candidateId);
}

abstract interface class RideRequestRepository {
  List<RideRequest> seededRequests();
}

abstract interface class CommuteCircleRepository {
  Future<RepositoryResult<List<CommuteCircle>>> getCircles();
  Future<RepositoryResult<CommuteCircle>> getCircle(String id);
  Future<RepositoryResult<CommuteRequest>> requestToJoin({
    required List<CommuteRequest> currentRequests,
    required String requesterProfileId,
    required String circleId,
    required Commute commute,
    required CommuterProfile profile,
  });
  Future<RepositoryResult<List<CommuteCircle>>> applyMembershipDecision({
    required List<CommuteCircle> circles,
    required CommuteRequest request,
    required CommuteRequestStatus status,
  });
  Future<RepositoryResult<List<CommuteCircle>>> pauseParticipation({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
    required bool paused,
  });
  Future<RepositoryResult<List<CommuteCircle>>> leaveCircle({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  });
  Future<RepositoryResult<List<CommuteCircle>>> pauseCircle({
    required List<CommuteCircle> circles,
    required String circleId,
  });
  Future<RepositoryResult<List<CommuteCircle>>> resumeCircle({
    required List<CommuteCircle> circles,
    required String circleId,
  });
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
  });
  Future<RepositoryResult<List<CommuteCircle>>> nominateBackupDriver({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  });
  Future<RepositoryResult<List<CommuteCircle>>> transferOrganiser({
    required List<CommuteCircle> circles,
    required String circleId,
    required String profileId,
  });
  Future<RepositoryResult<List<CommuteCircle>>> applyCostShare({
    required List<CommuteCircle> circles,
    required String circleId,
    String corridorBand,
    bool clear,
    String? idempotencyKey,
  });
}

abstract interface class JourneyRepository {
  Future<RepositoryResult<List<JourneyOccurrence>>> getJourneys();
  Future<RepositoryResult<List<RecentJourneySummary>>> getRecentJourneys({
    int limit = 10,
  });
  Future<RepositoryResult<RecentJourneyPage>> getRecentJourneyPage({
    int limit = 10,
    int offset = 0,
    String? cursor,
    String state = 'all',
    String? circleId,
    String? from,
    String? to,
  });
  Future<RepositoryResult<JourneyOccurrence>> getJourneyById(String journeyId);
  Future<RepositoryResult<void>> confirmAttendance({
    required String journeyId,
    required JourneyAttendanceStatus status,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> cancelJourney({
    required String journeyId,
    required String reason,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> selectBackup({
    required String journeyId,
    required String driverProfileId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> acknowledgeMeetingPoint({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearAcknowledgeMeetingPoint({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markWaitingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearWaitingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markSpottedVehicle({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearSpottedVehicle({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markWalkingToPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearWalkingToPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markBoarded({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markPassengerArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearPassengerArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearBoarded({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markDriverEnRoute({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearDriverEnRoute({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> refreshProgressSignal({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> refreshReadinessSignal({
    required String journeyId,
    String? signalKey,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> refreshDelaySignal({
    required String journeyId,
    required String role,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> refreshSkipSignal({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> refreshAckSignal({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> refreshThanksSignal({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> refreshFeedbackSignal({
    required String journeyId,
    String? aboutProfileId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markDriverDelayed({
    required String journeyId,
    required int minutes,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearDriverDelayed({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markPassengerDelayed({
    required String journeyId,
    required int minutes,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearPassengerDelayed({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> skipToday({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearSkipToday({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markDriverArrivedAtPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearDriverArrivedAtPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markDriverLookingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearDriverLookingAtPickup({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markDriverLastCall({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markDriverReadyToBoard({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearDriverReadyToBoard({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearDriverLastCall({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markJourneyUnderway({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearJourneyUnderway({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearArrivedAtWorksite({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> markJourneyComplete({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearJourneyComplete({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> thankDriver({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearThanks({
    required String journeyId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> clearFeedback({
    required String journeyId,
    String? aboutProfileId,
    String? idempotencyKey,
  });
  Future<RepositoryResult<void>> submitCommuteFeedback({
    required String journeyId,
    required String aboutProfileId,
    required List<String> tags,
    String? idempotencyKey,
  });
}

abstract interface class ReliabilityRepository {
  Future<RepositoryResult<CommuteReliabilityProfile>> getForProfile(String id);
}

abstract interface class WorkplaceVerificationRepository {
  Future<RepositoryResult<WorkplaceVerificationSession>> start({
    required String workplaceId,
    required String worksiteId,
    required String email,
  });
  Future<RepositoryResult<bool>> verify({
    required String workplaceId,
    required String worksiteId,
    required String email,
    required String code,
  });
}

abstract interface class CommuteRequestRepository {
  Future<RepositoryResult<List<CommuteRequest>>> getRequests();
}

abstract interface class MessagingRepository {
  Future<RepositoryResult<MessageThread>> getOrCreateCircleThread({
    required List<MessageThread> threads,
    required CommuteCircle circle,
    required String requesterProfileId,
  });
  Future<RepositoryResult<MessageThread>> sendMessage({
    required MessageThread thread,
    required String senderProfileId,
    required String body,
    String? idempotencyKey,
  });
  Future<RepositoryResult<MessageModerationReport>> reportMessage({
    required MessageThread thread,
    required CommuteMessage message,
    required String reporterProfileId,
    required String reason,
  });
}

abstract interface class NotificationRepository {
  Future<RepositoryResult<CommuteNotification>> create({
    required CommuteNotificationType type,
    required String title,
    required String body,
    required CommuteNotificationPriority priority,
    String? contextRoute,
  });
  Future<RepositoryResult<List<CommuteNotification>>> markRead({
    required List<CommuteNotification> notifications,
    required String notificationId,
  });
  Future<RepositoryResult<List<CommuteNotification>>> markAllRead({
    required List<CommuteNotification> notifications,
  });
}
