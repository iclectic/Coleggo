import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../data/models/app_state.dart';
import '../data/models/ride_request.dart';
import '../features/circles/attendance_summary_screen.dart';
import '../features/circles/circle_details_screen.dart';
import '../features/circles/circles_screen.dart';
import '../features/circles/incident_report_screen.dart';
import '../features/commute/accepted_commute_screen.dart';
import '../features/commute/commute_form_screen.dart';
import '../features/home/home_screen.dart';
import '../features/home/journey_history_detail_screen.dart';
import '../features/home/journey_history_list_screen.dart';
import '../features/journeys/seat_board_screen.dart';
import '../features/matches/match_details_screen.dart';
import '../features/matches/matches_screen.dart';
import '../features/matches/request_confirmation_screen.dart';
import '../features/messages/message_thread_screen.dart';
import '../features/notifications/notifications_screen.dart';
import '../features/notifications/push_deliveries_screen.dart';
import '../features/auth/auth_screen.dart';
import '../features/auth/linked_accounts_screen.dart';
import '../features/onboarding/onboarding_screen.dart';
import '../features/places/city_screen.dart';
import '../features/places/journey_map_screen.dart';
import '../features/profile/offline_outbox_screen.dart';
import '../features/profile/profile_screen.dart';
import '../features/profile/profile_setup_screen.dart';
import '../features/profile/settings_safety_screen.dart';
import '../features/requests/requests_screen.dart';
import '../features/shell/app_shell.dart';
import '../features/validation/validation_notes_screen.dart';
import '../features/workplace/efficiency_metrics_screen.dart';
import '../features/workplace/invitation_screen.dart';
import '../features/workplace/slo_screen.dart';
import '../features/workplace/capacity_hints_screen.dart';
import '../features/workplace/incident_queue_screen.dart';
import '../features/workplace/jobs_catalog_screen.dart';
import '../features/workplace/moderation_queue_screen.dart';
import '../features/workplace/privacy_data_screen.dart';
import '../features/workplace/reliability_screen.dart';
import '../features/workplace/telemetry_diagnostics_screen.dart';
import '../features/workplace/verification_renewal_screen.dart';
import '../features/workplace/verification_screen.dart';
import '../features/workplace/workplace_search_screen.dart';
import 'route_observer.dart';

GoRouter createRouter(AppState state) {
  String setupLocation() => !state.onboardingComplete
      ? '/onboarding'
      : state.selectedWorkplaceId == null
      ? '/workplace'
      : !(state.accountSignedIn ||
            state.workplaceVerified ||
            state.setupComplete)
      ? '/auth'
      : !state.workplaceVerified
      ? '/verify'
      : !state.setupComplete
      ? '/setup'
      : switch (state.selectedTab) {
          1 => '/matches',
          2 => '/circles',
          3 => '/requests',
          4 => '/profile',
          _ => '/home',
        };

  final initialLocation = setupLocation();
  return GoRouter(
    initialLocation: initialLocation,
    observers: [coleggoRouteObserver],
    redirect: (context, routerState) {
      final location = routerState.matchedLocation;
      final setupRoute = setupLocation();
      final isSetupRoute = {
        '/onboarding',
        '/workplace',
        '/auth',
        '/verify',
        '/setup',
      }.contains(location);
      if (!state.setupComplete && location != setupRoute) return setupRoute;
      if (state.setupComplete && isSetupRoute) return '/home';
      return null;
    },
    routes: [
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/workplace',
        builder: (context, state) => const WorkplaceSearchScreen(),
      ),
      GoRoute(path: '/auth', builder: (context, state) => const AuthScreen()),
      GoRoute(
        path: '/verify',
        builder: (context, state) => const VerificationScreen(),
      ),
      GoRoute(
        path: '/linked-accounts',
        builder: (context, state) => const LinkedAccountsScreen(),
      ),
      GoRoute(
        path: '/setup',
        builder: (context, state) => const ProfileSetupScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => AppShell(navigationShell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/home',
                builder: (context, state) => const HomeScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/matches',
                builder: (context, state) => const MatchesScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/circles',
                builder: (context, state) => const CirclesScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/requests',
                builder: (context, state) => const RequestsScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profile',
                builder: (context, state) => const ProfileScreen(),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/city',
        builder: (context, state) => const CityScreen(),
      ),
      GoRoute(
        path: '/map',
        builder: (context, state) {
          final journeyId = state.uri.queryParameters['journeyId'];
          return JourneyMapScreen(journeyId: journeyId);
        },
      ),
      GoRoute(
        path: '/seats',
        builder: (context, state) => const SeatBoardScreen(),
      ),
      GoRoute(
        path: '/journeys/history',
        builder: (context, state) => const JourneyHistoryListScreen(),
      ),
      GoRoute(
        path: '/journeys/:journeyId',
        builder: (context, state) => JourneyHistoryDetailScreen(
          journeyId: state.pathParameters['journeyId']!,
        ),
      ),
      GoRoute(
        path: '/circles/:circleId',
        builder: (context, state) =>
            CircleDetailsScreen(circleId: state.pathParameters['circleId']!),
      ),
      GoRoute(
        path: '/circles/:circleId/incident',
        builder: (context, state) =>
            IncidentReportScreen(circleId: state.pathParameters['circleId']!),
      ),
      GoRoute(
        path: '/circles/:circleId/attendance',
        builder: (context, state) => AttendanceSummaryScreen(
          circleId: state.pathParameters['circleId']!,
        ),
      ),
      GoRoute(
        path: '/efficiency',
        builder: (context, state) => const EfficiencyMetricsScreen(),
      ),
      GoRoute(
        path: '/capacity-hints',
        builder: (context, state) => const CapacityHintsScreen(),
      ),
      GoRoute(
        path: '/facilitator-jobs',
        builder: (context, state) => const JobsCatalogScreen(),
      ),
      GoRoute(
        path: '/reliability',
        builder: (context, state) => const ReliabilityScreen(),
      ),
      GoRoute(
        path: '/telemetry-diagnostics',
        builder: (context, state) => const TelemetryDiagnosticsScreen(),
      ),
      GoRoute(
        path: '/offline-outbox',
        builder: (context, state) => const OfflineOutboxScreen(),
      ),
      GoRoute(
        path: '/moderation-queue',
        builder: (context, state) => const ModerationQueueScreen(),
      ),
      GoRoute(
        path: '/incident-queue',
        builder: (context, state) => const IncidentQueueScreen(),
      ),
      GoRoute(
        path: '/validation-notes',
        builder: (context, state) => const ValidationNotesScreen(),
      ),
      GoRoute(
        path: '/push-deliveries',
        builder: (context, state) => const PushDeliveriesScreen(),
      ),
      GoRoute(
        path: '/workplace-invitation',
        builder: (context, state) => const InvitationScreen(),
      ),
      GoRoute(
        path: '/verification-renewal',
        builder: (context, state) => const VerificationRenewalScreen(),
      ),
      GoRoute(
        path: '/privacy-data',
        builder: (context, state) => const PrivacyDataScreen(),
      ),
      GoRoute(path: '/slo', builder: (context, state) => const SloScreen()),
      GoRoute(
        path: '/matches/:profileId',
        builder: (context, state) =>
            MatchDetailsScreen(profileId: state.pathParameters['profileId']!),
      ),
      GoRoute(
        path: '/messages/:threadId',
        builder: (context, state) =>
            MessageThreadScreen(threadId: state.pathParameters['threadId']!),
      ),
      GoRoute(
        path: '/notifications',
        builder: (context, state) => const NotificationsScreen(),
      ),
      GoRoute(
        path: '/matches/:profileId/confirm',
        builder: (context, state) => RequestConfirmationScreen(
          profileId: state.pathParameters['profileId']!,
          kind: state.extra as RequestKind? ?? RequestKind.seat,
        ),
      ),
      GoRoute(
        path: '/accepted',
        builder: (context, state) =>
            AcceptedCommuteScreen(requestId: state.extra as String?),
      ),
      GoRoute(
        path: '/commute/edit',
        builder: (context, state) => const CommuteFormScreen(),
      ),
      GoRoute(
        path: '/settings',
        builder: (context, state) => const SettingsScreen(),
      ),
      GoRoute(
        path: '/safety',
        builder: (context, state) => const SafetyScreen(),
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      appBar: AppBar(title: const Text('Page not found')),
      body: Center(
        child: FilledButton(
          onPressed: () => context.go('/home'),
          child: const Text('Return home'),
        ),
      ),
    ),
  );
}
