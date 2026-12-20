import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/formatters.dart';
import '../../core/utils/open_commute_directions.dart';
import '../../core/utils/open_pickup_maps.dart';
import '../../core/utils/open_worksite_maps.dart';
import '../../core/utils/share_trip_summary.dart';
import '../../core/widgets/compatibility_indicator.dart';
import '../../core/widgets/profile_avatar.dart';
import '../../data/models/commute_circle.dart';
import '../../data/models/commute_request.dart';
import '../../data/models/journey.dart';
import '../../data/models/location_share_pin.dart';
import '../../data/models/ride_request.dart';
import '../state/providers.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(appControllerProvider);
    final profile = state.profile!;
    final commute = state.commute!;
    final worksite = ref
            .watch(workplaceRepositoryProvider)
            .findWorksite(commute.worksiteId)
            ?.name ??
        'Worksite';
    final matches = ref.watch(matchesProvider);
    final activeCircle = state.circles
        .where((circle) => circle.id == state.activeCircleId)
        .firstOrNull;
    final nextJourney = activeCircle == null
        ? null
        : state.journeys
              .where((journey) => journey.circleId == activeCircle.id)
              .firstOrNull;
    final nextCircleIds = state.journeys
        .map((journey) => journey.circleId)
        .where((id) => id.isNotEmpty)
        .toSet()
        .toList();
    final nextCircleChoices = state.circles
        .where((circle) => nextCircleIds.contains(circle.id))
        .toList();
    final reliability = state.reliabilityProfiles.firstOrNull;
    final accepted = state.requests
        .where((item) => item.status == RequestStatus.accepted)
        .length;
    final pendingIncoming = state.requests
        .where(
          (item) =>
              item.direction == RequestDirection.incoming &&
              item.status == RequestStatus.pending,
        )
        .length;
    final circleJoinRequests = state.commuteRequests
        .where(
          (request) =>
              request.type == CommuteRequestType.joinCircle &&
              request.status == CommuteRequestStatus.pending &&
              request.isActive,
        )
        .length;
    final unreadNotifications = state.notifications
        .where((notification) => !notification.read)
        .length;
    return Scaffold(
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              AppConstants.appName,
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
            Text(
              AppConstants.tagline,
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.normal),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () => context.push('/notifications'),
            icon: Badge.count(
              count: unreadNotifications,
              isLabelVisible: unreadNotifications > 0,
              child: const Icon(Icons.notifications_outlined),
            ),
            tooltip: 'Notifications',
          ),
          IconButton(
            onPressed: () => context.push('/safety'),
            icon: const Icon(Icons.shield_outlined),
            tooltip: 'Safety information',
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            maxWidth: AppConstants.maxContentWidth,
          ),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
            children: [
              Text(
                'Hello, ${profile.firstName}',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 4),
              const Text('Your private workplace commute network.'),
              const SizedBox(height: 12),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.event_seat_outlined),
                title: const Text('Today\'s rides'),
                subtitle: const Text(
                  'See colleague rides to your worksite and seats still open.',
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push('/seats'),
              ),
              const SizedBox(height: 8),
              Builder(
                builder: (context) {
                  ref.watch(preferredCityRevisionProvider);
                  final city = ref
                      .read(appControllerProvider.notifier)
                      .loadPreferredCity();
                  return ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Icon(Icons.public),
                    title: Text(city.displayLabel),
                    subtitle: const Text(
                      'The map follows your town, city or country.',
                    ),
                    trailing: Wrap(
                      spacing: 4,
                      children: [
                        TextButton(
                          onPressed: () => context.push('/map'),
                          child: const Text('Map'),
                        ),
                        TextButton(
                          onPressed: () => context.push('/city'),
                          child: const Text('Change'),
                        ),
                      ],
                    ),
                    onTap: () => context.push('/map'),
                  );
                },
              ),
              const SizedBox(height: 8),
              if (nextCircleChoices.length > 1) ...[
                Text(
                  'Choose which Circle journey to follow',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final circle in nextCircleChoices)
                      ChoiceChip(
                        label: Text(circle.name),
                        selected: circle.id == state.activeCircleId,
                        onSelected: (selected) {
                          if (!selected) return;
                          ref
                              .read(appControllerProvider.notifier)
                              .selectActiveCircle(circle.id);
                        },
                      ),
                  ],
                ),
                const SizedBox(height: 12),
              ],
              _NextJourneyCard(
                circle: activeCircle,
                journey: nextJourney,
                worksiteName: worksite,
                fallback:
                    '${profile.homeArea} to $worksite · ${formatDays(commute.days)}',
              ),
              if (nextJourney != null) ...[
                const SizedBox(height: 12),
                _JourneyLocationShareSection(journey: nextJourney),
              ],
              const SizedBox(height: 16),
              _ActionCentre(
                pendingIncoming: pendingIncoming,
                circleJoinRequests: circleJoinRequests,
                journey: nextJourney,
              ),
              if (state.recentJourneys.isNotEmpty) ...[
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Recent journeys',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                    ),
                    TextButton(
                      onPressed: () => context.push('/journeys/history'),
                      child: const Text('See all'),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  'Completed and archived Circle journeys. Manual signals only, not live GPS.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 8),
                for (final recent in state.recentJourneys.take(5))
                  Card(
                    margin: const EdgeInsets.only(bottom: 8),
                    child: ListTile(
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 8,
                      ),
                      leading: CircleAvatar(
                        child: Icon(
                          recent.isArchived
                              ? Icons.inventory_2_outlined
                              : Icons.check_circle_outline,
                        ),
                      ),
                      title: Text(
                        recent.circleName,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        [
                          recent.statusLabel,
                          DateFormat('EEE d MMM').format(
                            recent.scheduledFor.toLocal(),
                          ),
                          if ((recent.worksiteName ?? '').trim().isNotEmpty)
                            recent.worksiteName!.trim(),
                          if ((recent.meetingPointLabel ?? '')
                              .trim()
                              .isNotEmpty)
                            recent.meetingPointLabel!.trim(),
                        ].join(' · '),
                      ),
                      trailing: const Icon(Icons.chevron_right_rounded),
                      onTap: () => context.push('/journeys/${recent.id}'),
                    ),
                  ),
              ],
              const SizedBox(height: 16),
              if (activeCircle != null)
                Card(
                  child: ListTile(
                    contentPadding: const EdgeInsets.all(16),
                    leading: const CircleAvatar(
                      child: Icon(Icons.groups_2_outlined),
                    ),
                    title: Text(activeCircle.name),
                    subtitle: Text(
                      '${formatDays(activeCircle.days)} · ${activeCircle.availableSeats} seat remaining',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/circles/${activeCircle.id}'),
                  ),
                )
              else
                Card(
                  child: ListTile(
                    contentPadding: const EdgeInsets.all(16),
                    leading: const CircleAvatar(
                      child: Icon(Icons.groups_2_outlined),
                    ),
                    title: const Text('No active Commute Circle yet'),
                    subtitle: const Text(
                      'Start with one of your strongest colleague matches.',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.go('/circles'),
                  ),
                ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _StatCard(
                      icon: Icons.auto_awesome_rounded,
                      value: '${matches.length}',
                      label: 'compatible colleagues',
                      onTap: () => context.go('/matches'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _StatCard(
                      icon: Icons.mark_email_unread_outlined,
                      value: '${pendingIncoming + circleJoinRequests}',
                      label: 'requests to review',
                      onTap: () => context.go('/requests'),
                    ),
                  ),
                ],
              ),
              if (accepted > 0) ...[
                const SizedBox(height: 16),
                Card(
                  child: ListTile(
                    contentPadding: const EdgeInsets.all(16),
                    leading: const CircleAvatar(
                      child: Icon(Icons.handshake_rounded),
                    ),
                    title: Text(
                      '$accepted accepted recurring ${accepted == 1 ? 'commute' : 'commutes'}',
                    ),
                    subtitle: const Text(
                      'View agreed days and public meeting-point guidance',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/accepted'),
                  ),
                ),
              ],
              const SizedBox(height: 26),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Top matches',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  TextButton(
                    onPressed: () => context.go('/matches'),
                    child: const Text('See all'),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              for (final match in matches.take(3))
                Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  child: ListTile(
                    contentPadding: const EdgeInsets.all(14),
                    leading: ProfileAvatar(initials: match.profile.initials),
                    title: Text(
                      match.profile.firstName,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      '${match.profile.homeArea} · ${match.reasons.take(2).join(' · ')}',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    trailing: CompatibilityIndicator(
                      score: match.score,
                      size: 52,
                    ),
                    onTap: () => context.push('/matches/${match.profile.id}'),
                  ),
                ),
              const SizedBox(height: 16),
              if (reliability != null)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Your reliability summary',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 10),
                        for (final signal in reliability.positives.take(3))
                          Padding(
                            padding: const EdgeInsets.only(bottom: 6),
                            child: Row(
                              children: [
                                const Icon(Icons.check_rounded, size: 18),
                                const SizedBox(width: 8),
                                Expanded(child: Text(signal.label)),
                              ],
                            ),
                          ),
                        const SizedBox(height: 6),
                        const Text(
                          'Workplace verification does not confirm driving ability, insurance, criminal history or personal character.',
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NextJourneyCard extends ConsumerWidget {
  const _NextJourneyCard({
    required this.circle,
    required this.journey,
    required this.worksiteName,
    required this.fallback,
  });

  final CommuteCircle? circle;
  final JourneyOccurrence? journey;
  final String worksiteName;
  final String fallback;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final catalogueWorksite = circle == null || circle!.worksiteId.isEmpty
        ? null
        : ref
            .watch(workplaceRepositoryProvider)
            .findWorksite(circle!.worksiteId);
    final worksiteLatitude = journey?.tripCard?.worksiteApproxLatitude ??
        catalogueWorksite?.approxLatitude;
    final worksiteLongitude = journey?.tripCard?.worksiteApproxLongitude ??
        catalogueWorksite?.approxLongitude;
    final hasWorksitePin = journey?.tripCard?.hasMappedWorksite == true ||
        catalogueWorksite?.hasMappedPublicPin == true;
    return Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.event_available_outlined),
              const SizedBox(width: 8),
              Text(
                'Next journey',
                style: Theme.of(
                  context,
                ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            circle?.name ?? fallback,
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 6),
          Text(
            journey == null
                ? worksiteName
                : () {
                    final pickup = journey!.tripCard?.plannedPickupLabel ??
                        (journey!.departureWindowStartMinutes == 0 &&
                                journey!.departureWindowEndMinutes == 0
                            ? journey!.tripCard?.departureWindow
                            : '${formatMinutes(journey!.departureWindowStartMinutes)} to ${formatMinutes(journey!.departureWindowEndMinutes)}');
                    final site =
                        journey!.tripCard?.worksiteName ?? worksiteName;
                    if (pickup == null || pickup.isEmpty) return site;
                    final leg = journey!.isReturnRide
                        ? 'Ride home'
                        : 'To the worksite';
                    return '$leg · $pickup · $site';
                  }(),
          ),
          if (journey?.tripCard?.plannedPickupLabel != null) ...[
            const SizedBox(height: 4),
            Text(
              'Planned pickup window: ${journey!.tripCard!.plannedPickupLabel}',
            ),
          ],
          if (journey?.tripCard?.plannedDestinationLabel != null) ...[
            const SizedBox(height: 4),
            Text(
              'Planned destination arrival: ${journey!.tripCard!.plannedDestinationLabel}',
            ),
          ],
          if ((journey?.tripCard?.worksiteName ?? worksiteName)
              .trim()
              .isNotEmpty) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => openWorksiteInMaps(
                context,
                worksiteName:
                    journey?.tripCard?.worksiteName ?? worksiteName,
                workplaceName: journey?.tripCard?.workplaceName,
                latitude: worksiteLatitude,
                longitude: worksiteLongitude,
              ),
              child: Text(
                hasWorksitePin
                    ? 'Open worksite pin in Maps'
                    : 'Open worksite in Maps',
              ),
            ),
          ],
          if (journey?.tripCard?.meetingPointLabel != null) ...[
            const SizedBox(height: 8),
            Text('Pickup: ${journey!.tripCard!.meetingPointLabel}'),
            if ((journey!.tripCard!.pickupRecognitionNote ?? '')
                .trim()
                .isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(
                'Pickup tip: ${journey!.tripCard!.pickupRecognitionNote}',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
            ],
            if (journey!.tripCard!.hasMappedPublicLandmark) ...[
              Text(
                'Public landmark linked for Maps (not live tracking)',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  OutlinedButton(
                    onPressed: () => openPickupInMaps(
                      context,
                      latitude:
                          journey!.tripCard!.meetingPlaceApproxLatitude!,
                      longitude:
                          journey!.tripCard!.meetingPlaceApproxLongitude!,
                      label: journey!.tripCard!.meetingPointLabel,
                    ),
                    child: const Text('Open pickup in Maps'),
                  ),
                  if ((journey!.tripCard!.worksiteName ?? worksiteName)
                      .trim()
                      .isNotEmpty)
                    OutlinedButton(
                      onPressed: () => openCommuteDirectionsInMaps(
                        context,
                        originLatitude:
                            journey!.tripCard!.meetingPlaceApproxLatitude!,
                        originLongitude:
                            journey!.tripCard!.meetingPlaceApproxLongitude!,
                        originLabel: journey!.tripCard!.meetingPointLabel,
                        worksiteName:
                            journey!.tripCard!.worksiteName ?? worksiteName,
                        workplaceName: journey!.tripCard!.workplaceName,
                        destinationLatitude: worksiteLatitude,
                        destinationLongitude: worksiteLongitude,
                      ),
                      child: const Text('Directions to worksite'),
                    ),
                ],
              ),
            ],
            Text(
              () {
                final base =
                    (journey!.tripCard!.meetingPointAcknowledgedLabel ?? '')
                            .trim()
                            .isNotEmpty
                        ? journey!.tripCard!.meetingPointAcknowledgedLabel!
                        : (journey!.tripCard!.meetingPointAcknowledgedByMe
                            ? 'You acknowledged this pickup · ${journey!.tripCard!.meetingPointAcknowledgedCount} member(s) agreed'
                            : '${journey!.tripCard!.meetingPointAcknowledgedCount} member(s) acknowledged this pickup');
                if (!journey!.tripCard!.meetingPointAcknowledgedByMe) {
                  return base;
                }
                final age =
                    (journey!.tripCard!.meetingPointAcknowledgedAgeLabel ?? '')
                        .trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (journey!.tripCard!.meetingPointAcknowledgedMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            Text(
              () {
                final base =
                    (journey!.tripCard!.walkingToPickupLabel ?? '')
                            .trim()
                            .isNotEmpty
                        ? journey!.tripCard!.walkingToPickupLabel!
                        : (journey!.tripCard!.walkingToPickupByMe
                            ? 'You are on the way to pickup · ${journey!.tripCard!.walkingToPickupCount} member(s) on the way'
                            : '${journey!.tripCard!.walkingToPickupCount} member(s) on the way to pickup');
                if (!journey!.tripCard!.walkingToPickupByMe) return base;
                final age =
                    (journey!.tripCard!.walkingToPickupAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (journey!.tripCard!.walkingToPickupMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            Text(
              () {
                final base =
                    (journey!.tripCard!.waitingAtPickupLabel ?? '')
                            .trim()
                            .isNotEmpty
                        ? journey!.tripCard!.waitingAtPickupLabel!
                        : (journey!.tripCard!.waitingAtPickupByMe
                            ? 'You are waiting at pickup · ${journey!.tripCard!.waitingAtPickupCount} member(s) waiting'
                            : '${journey!.tripCard!.waitingAtPickupCount} member(s) waiting at pickup');
                if (!journey!.tripCard!.waitingAtPickupByMe) return base;
                final age =
                    (journey!.tripCard!.waitingAtPickupAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (journey!.tripCard!.waitingAtPickupMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.spottedVehicleLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.spottedVehicleCount > 0) ...[
              Text(
                () {
                  final base =
                      (journey!.tripCard!.spottedVehicleLabel ?? '')
                              .trim()
                              .isNotEmpty
                          ? journey!.tripCard!.spottedVehicleLabel!
                          : (journey!.tripCard!.spottedVehicleByMe
                              ? 'You can see the vehicle · ${journey!.tripCard!.spottedVehicleCount} member(s) can see it'
                              : '${journey!.tripCard!.spottedVehicleCount} member(s) can see the vehicle');
                  if (!journey!.tripCard!.spottedVehicleByMe) return base;
                  final age =
                      (journey!.tripCard!.spottedVehicleAgeLabel ?? '').trim();
                  return age.isEmpty ? base : '$base · $age';
                }(),
                style: Theme.of(context).textTheme.bodySmall,
              ),
              if (journey!.tripCard!.spottedVehicleMayBeStale)
                Text(
                  'This manual signal may be out of date',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
            ],
            Text(
              () {
                final base =
                    (journey!.tripCard!.boardedLabel ?? '').trim().isNotEmpty
                        ? journey!.tripCard!.boardedLabel!
                        : (journey!.tripCard!.boardedByMe
                            ? 'You have boarded · ${journey!.tripCard!.boardedCount} member(s) boarded'
                            : '${journey!.tripCard!.boardedCount} member(s) boarded');
                if (!journey!.tripCard!.boardedByMe) return base;
                final age = (journey!.tripCard!.boardedAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (journey!.tripCard!.boardedMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.allTravellingBoardedLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.allTravellingBoarded)
              Text(
                (journey!.tripCard!.allTravellingBoardedLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.allTravellingBoardedLabel!
                    : 'All travelling colleagues have boarded',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.passengerArrivedAtWorksiteLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.passengerArrivedAtWorksiteCount > 0) ...[
              Text(
                () {
                  final base =
                      (journey!.tripCard!.passengerArrivedAtWorksiteLabel ?? '')
                              .trim()
                              .isNotEmpty
                          ? journey!.tripCard!.passengerArrivedAtWorksiteLabel!
                          : (journey!.tripCard!.passengerArrivedAtWorksiteByMe
                              ? 'You have arrived at worksite · ${journey!.tripCard!.passengerArrivedAtWorksiteCount} member(s) arrived'
                              : '${journey!.tripCard!.passengerArrivedAtWorksiteCount} member(s) arrived at worksite');
                  if (!journey!.tripCard!.passengerArrivedAtWorksiteByMe) {
                    return base;
                  }
                  final age =
                      (journey!.tripCard!.passengerArrivedAtWorksiteAgeLabel ??
                              '')
                          .trim();
                  return age.isEmpty ? base : '$base · $age';
                }(),
                style: Theme.of(context).textTheme.bodySmall,
              ),
              if (journey!.tripCard!.passengerArrivedAtWorksiteMayBeStale)
                Text(
                  'This manual signal may be out of date',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
            ],
            if ((journey!.tripCard!.allBoardedArrivedAtWorksiteLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.allBoardedArrivedAtWorksite)
              Text(
                (journey!.tripCard!.allBoardedArrivedAtWorksiteLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.allBoardedArrivedAtWorksiteLabel!
                    : 'All boarded colleagues have marked arrival at worksite',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.travellingToWorksiteLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.travellingToWorksiteCount > 0)
              Text(
                (journey!.tripCard!.travellingToWorksiteLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.travellingToWorksiteLabel!
                    : (journey!.tripCard!.travellingToWorksiteByMe
                        ? 'You are still travelling to worksite · ${journey!.tripCard!.travellingToWorksiteCount} member(s) still travelling'
                        : '${journey!.tripCard!.travellingToWorksiteCount} member(s) still travelling to worksite'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.expectedAtPickupLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.expectedAtPickupCount > 0)
              Text(
                (journey!.tripCard!.expectedAtPickupLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.expectedAtPickupLabel!
                    : (journey!.tripCard!.expectedAtPickupByMe
                        ? 'You are still expected · ${journey!.tripCard!.expectedAtPickupCount} member(s) still expected'
                        : '${journey!.tripCard!.expectedAtPickupCount} member(s) still expected'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if (!journey!.tripCard!.meetingPointAcknowledgedByMe) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .acknowledgeMeetingPoint(journey!.id),
                child: const Text('Acknowledge pickup point'),
              ),
            ],
            if (journey!.tripCard!.canClearMeetingPointAcknowledged) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearAcknowledgeMeetingPoint(journey!.id),
                child: const Text('Clear pickup acknowledgement'),
              ),
            ],
            if (journey!.tripCard!.suggestRefreshStaleMeetingPointAck) ...[
              const SizedBox(height: 8),
              if ((journey!.tripCard!.suggestRefreshStaleMeetingPointAckLabel ??
                          '')
                      .trim()
                      .isNotEmpty)
                Text(
                  journey!.tripCard!.suggestRefreshStaleMeetingPointAckLabel!,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .refreshAckSignal(journey!.id),
                child: const Text('Confirm acknowledgement still accurate'),
              ),
            ],
            if (journey!.tripCard!.canMarkWalkingToPickup) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .markWalkingToPickup(journey!.id),
                child: const Text('I am on the way to pickup'),
              ),
            ],
            if (journey!.tripCard!.canClearWalkingToPickup) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearWalkingToPickup(journey!.id),
                child: const Text('Clear on the way to pickup'),
              ),
            ],
            if (journey!.tripCard!.suggestRefreshStaleWalkingToPickup) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .refreshReadinessSignal(
                      journey!.id,
                      signalKey: 'walkingToPickupAt',
                    ),
                child: const Text('Confirm on the way still accurate'),
              ),
            ],
            if (journey!.tripCard!.canMarkWaitingAtPickup) ...[
              if ((journey!.tripCard!.suggestMarkWaitingAtPickupLabel ?? '')
                      .trim()
                      .isNotEmpty ||
                  journey!.tripCard!.suggestMarkWaitingAtPickup) ...[
                const SizedBox(height: 8),
                Text(
                  (journey!.tripCard!.suggestMarkWaitingAtPickupLabel ?? '')
                          .trim()
                          .isNotEmpty
                      ? journey!.tripCard!.suggestMarkWaitingAtPickupLabel!
                      : 'Driver has arrived at the agreed pickup. Mark that you are waiting when ready.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .markWaitingAtPickup(journey!.id),
                child: Text(
                  journey!.tripCard!.suggestMarkWaitingAtPickup
                      ? 'Confirm I am waiting at pickup'
                      : 'I am waiting at pickup',
                ),
              ),
            ],
            if (journey!.tripCard!.canClearWaitingAtPickup) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearWaitingAtPickup(journey!.id),
                child: const Text('Clear waiting at pickup'),
              ),
            ],
            if (journey!.tripCard!.suggestRefreshStaleWaitingAtPickup) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .refreshReadinessSignal(
                      journey!.id,
                      signalKey: 'waitingAtPickupAt',
                    ),
                child: const Text('Confirm waiting still accurate'),
              ),
            ],
            if (journey!.tripCard!.canMarkSpottedVehicle) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .markSpottedVehicle(journey!.id),
                child: const Text('I can see the vehicle'),
              ),
            ],
            if (journey!.tripCard!.canClearSpottedVehicle) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearSpottedVehicle(journey!.id),
                child: const Text('Clear can see the vehicle'),
              ),
            ],
            if (journey!.tripCard!.suggestRefreshStaleSpottedVehicle) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .refreshReadinessSignal(
                      journey!.id,
                      signalKey: 'spottedVehicleAt',
                    ),
                child: const Text('Confirm can see vehicle still accurate'),
              ),
            ],
            if (journey!.tripCard!.canMarkBoarded) ...[
              if ((journey!.tripCard!.suggestMarkBoardedLabel ?? '')
                      .trim()
                      .isNotEmpty ||
                  journey!.tripCard!.suggestMarkBoarded) ...[
                const SizedBox(height: 8),
                Text(
                  (journey!.tripCard!.suggestMarkBoardedLabel ?? '')
                          .trim()
                          .isNotEmpty
                      ? journey!.tripCard!.suggestMarkBoardedLabel!
                      : 'Driver is ready for boarding. Mark that you have boarded when ready.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .markBoarded(journey!.id),
                child: Text(
                  journey!.tripCard!.suggestMarkBoarded
                      ? 'Confirm I have boarded'
                      : 'I have boarded',
                ),
              ),
            ],
            if (journey!.tripCard!.canClearBoarded) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearBoarded(journey!.id),
                child: const Text('Clear boarded'),
              ),
            ],
            if (journey!.tripCard!.suggestRefreshStaleBoarded) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .refreshReadinessSignal(
                      journey!.id,
                      signalKey: 'boardedAt',
                    ),
                child: const Text('Confirm boarded still accurate'),
              ),
            ],
            if ((journey!.tripCard!.suggestRefreshStaleReadinessLabel ?? '')
                .trim()
                .isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                journey!.tripCard!.suggestRefreshStaleReadinessLabel!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            if (journey!.tripCard!.canMarkPassengerArrivedAtWorksite) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .markPassengerArrivedAtWorksite(journey!.id),
                child: const Text('I have arrived at worksite'),
              ),
            ],
            if (journey!.tripCard!.canClearPassengerArrivedAtWorksite) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearPassengerArrivedAtWorksite(journey!.id),
                child: const Text('Clear arrived at worksite'),
              ),
            ],
          ],
          if (journey?.tripCard?.progressLabel != null) ...[
            const SizedBox(height: 8),
            Text(
              journey!.tripCard!.progressLabel!,
              style: Theme.of(context).textTheme.titleSmall,
            ),
            if ((journey!.tripCard!.lastRefreshedLabel ?? '').trim().isNotEmpty)
              Text(
                journey!.tripCard!.lastRefreshedLabel!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.progressStaleHint ?? '').trim().isNotEmpty)
              Text(
                'This manual signal ${journey!.tripCard!.progressStaleHint}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.suggestRefreshStaleSignalLabel ?? '')
                .trim()
                .isNotEmpty) ...[
              Text(
                journey!.tripCard!.suggestRefreshStaleSignalLabel!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
              if (journey!.tripCard!.suggestRefreshStaleSignal) ...[
                const SizedBox(height: 8),
                FilledButton(
                  onPressed: () => ref
                      .read(appControllerProvider.notifier)
                      .refreshProgressSignal(journey!.id),
                  child: const Text('Confirm still accurate'),
                ),
              ],
            ],
            if (journey!.tripCard!.progressSteps.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                journey!.tripCard!.progressSteps
                    .map(
                      (step) =>
                          '${step.done || step.current ? '●' : '○'} ${step.label}',
                    )
                    .join('\n'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
              Text(
                'Manual commute stages, not live map tracking',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ] else if (journey?.tripCard?.driverArrivedAtWorksite == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.worksiteName == null
                    ? 'Arrived at worksite'
                    : 'Arrived at ${journey!.tripCard!.worksiteName}';
                final age =
                    (journey!.tripCard!.driverArrivedAtWorksiteAgeLabel ?? '')
                        .trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            if (journey!.tripCard!.driverArrivedAtWorksiteMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ] else if (journey?.tripCard?.driverUnderwayToWorksite == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.worksiteName == null
                    ? 'Commute to worksite is underway'
                    : 'Commute to ${journey!.tripCard!.worksiteName} is underway';
                final age =
                    (journey!.tripCard!.driverUnderwayAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            if (journey!.tripCard!.driverUnderwayMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ] else if (journey?.tripCard?.driverLastCall == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.driverFirstName == null
                    ? 'Last call at the agreed pickup: board now if you are travelling'
                    : '${journey!.tripCard!.driverFirstName} has given last call at pickup: board now if you are travelling';
                final age =
                    (journey!.tripCard!.driverLastCallAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            Text(
              journey!.tripCard!.driverLastCallMayBeStale
                  ? 'Manual signal, not live GPS · may be out of date'
                  : 'Manual signal, not live GPS',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ] else if (journey?.tripCard?.driverLookingAtPickup == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.driverFirstName == null
                    ? 'Driver is looking for you at the agreed pickup'
                    : '${journey!.tripCard!.driverFirstName} is looking for you at the agreed pickup';
                final age =
                    (journey!.tripCard!.driverLookingAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            Text(
              journey!.tripCard!.driverLookingMayBeStale
                  ? 'Manual signal, not live GPS · may be out of date'
                  : 'Manual signal, not live GPS',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ] else if (journey?.tripCard?.driverReadyToBoard == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.driverFirstName == null
                    ? 'Driver is ready for boarding at the agreed pickup'
                    : '${journey!.tripCard!.driverFirstName} is ready for boarding at the agreed pickup';
                final age =
                    (journey!.tripCard!.driverReadyToBoardAgeLabel ?? '')
                        .trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            Text(
              journey!.tripCard!.driverReadyToBoardMayBeStale
                  ? 'Manual signal, not live GPS · may be out of date'
                  : 'Manual signal, not live GPS',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ] else if (journey?.tripCard?.driverArrivedAtPickup == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.driverFirstName == null
                    ? 'Driver is at the agreed pickup'
                    : '${journey!.tripCard!.driverFirstName} is at the agreed pickup';
                final age =
                    (journey!.tripCard!.driverArrivedAtPickupAgeLabel ?? '')
                        .trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            if (journey!.tripCard!.driverArrivedAtPickupMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ] else if (journey?.tripCard?.driverEnRouteToPickup == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.driverFirstName == null
                    ? 'Driver is heading to the agreed pickup'
                    : '${journey!.tripCard!.driverFirstName} is heading to the agreed pickup';
                final age =
                    (journey!.tripCard!.driverEnRouteAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            if (journey!.tripCard!.driverEnRouteMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
          if (journey?.tripCard?.driverDelayLabel != null) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.driverFirstName == null
                    ? journey!.tripCard!.driverDelayLabel!
                    : '${journey!.tripCard!.driverFirstName}: ${journey!.tripCard!.driverDelayLabel}';
                final age =
                    (journey!.tripCard!.driverDelayedAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            Text(
              journey!.tripCard!.driverDelayedMayBeStale
                  ? 'Manual delay estimate, not live traffic ETA · may be out of date'
                  : 'Manual delay estimate, not live traffic ETA',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (journey?.tripCard?.passengerDelaySummaryLabel != null) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.passengerDelaySummaryLabel!;
                if (!journey!.tripCard!.passengerDelayedByMe) return base;
                final age =
                    (journey!.tripCard!.passengerDelayedAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            Text(
              journey!.tripCard!.passengerDelayedMayBeStale
                  ? 'Manual late-to-pickup estimate, not live traffic ETA · may be out of date'
                  : 'Manual late-to-pickup estimate, not live traffic ETA',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if ((journey?.tripCard?.delayWorkingDayNote ?? '')
              .trim()
              .isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              journey!.tripCard!.delayWorkingDayNote!,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (journey?.tripCard?.canMarkDriverEnRoute == true) ...[
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markDriverEnRoute(journey!.id),
              child: const Text('Mark heading to pickup'),
            ),
          ],
          if (journey?.tripCard?.canClearDriverEnRoute == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearDriverEnRoute(journey!.id),
              child: const Text('Clear heading to pickup'),
            ),
          ],
          if (journey?.tripCard?.canMarkDriverDelayed == true) ...[
            const SizedBox(height: 8),
            Text(
              journey!.tripCard!.driverUnderwayToWorksite
                  ? 'Mark running late to worksite'
                  : 'Mark running late',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final minutes in const [5, 10, 15, 20, 30])
                  OutlinedButton(
                    onPressed: () => ref
                        .read(appControllerProvider.notifier)
                        .markDriverDelayed(journey!.id, minutes),
                    child: Text('+$minutes min'),
                  ),
              ],
            ),
          ],
          if (journey?.tripCard?.canClearDriverDelayed == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearDriverDelayed(journey!.id),
              child: Text(
                journey!.tripCard!.driverDelayLeg == 'worksite'
                    ? 'Clear worksite late estimate'
                    : 'Clear running-late estimate',
              ),
            ),
          ],
          if (journey?.tripCard?.suggestRefreshStaleDriverDelayed == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .refreshDelaySignal(journey!.id, role: 'driver'),
              child: const Text('Confirm delay still accurate'),
            ),
          ],
          if (journey?.tripCard?.canMarkPassengerDelayed == true) ...[
            const SizedBox(height: 8),
            Text(
              'Mark late to pickup',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final minutes in const [5, 10, 15, 20, 30])
                  OutlinedButton(
                    onPressed: () => ref
                        .read(appControllerProvider.notifier)
                        .markPassengerDelayed(journey!.id, minutes),
                    child: Text('+$minutes min'),
                  ),
              ],
            ),
          ],
          if (journey?.tripCard?.canClearPassengerDelayed == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearPassengerDelayed(journey!.id),
              child: const Text('Clear late-to-pickup estimate'),
            ),
          ],
          if (journey?.tripCard?.suggestRefreshStalePassengerDelayed ==
              true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .refreshDelaySignal(journey!.id, role: 'passenger'),
              child: const Text('Confirm late-to-pickup still accurate'),
            ),
          ],
          if ((journey?.tripCard?.suggestRefreshStaleDelayLabel ?? '')
              .trim()
              .isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              journey!.tripCard!.suggestRefreshStaleDelayLabel!,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if ((journey?.tripCard?.skippedTodayLabel ?? '').trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base = journey!.tripCard!.skippedTodayLabel!;
                if (!journey!.tripCard!.skippedTodayByMe) return base;
                final age =
                    (journey!.tripCard!.skippedTodayAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (journey!.tripCard!.skippedTodayMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ] else if (journey?.tripCard?.skippedTodayByMe == true) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base =
                    'You cannot make this pickup · ${journey!.tripCard!.skippedTodayCount} member(s) skipped';
                final age =
                    (journey!.tripCard!.skippedTodayAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (journey!.tripCard!.skippedTodayMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ] else if ((journey?.tripCard?.skippedTodayCount ?? 0) > 0) ...[
            const SizedBox(height: 8),
            Text(
              '${journey!.tripCard!.skippedTodayCount} member(s) cannot make this pickup',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if ((journey?.tripCard?.skipWorkingDayNote ?? '')
              .trim()
              .isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              journey!.tripCard!.skipWorkingDayNote!,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (journey?.tripCard?.canSkipToday == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .skipToday(journey!.id),
              child: const Text('I cannot make this pickup'),
            ),
          ],
          if (journey?.tripCard?.canClearSkipToday == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearSkipToday(journey!.id),
              child: const Text('I can make this pickup again'),
            ),
          ],
          if (journey?.tripCard?.suggestRefreshStaleSkipToday == true) ...[
            const SizedBox(height: 8),
            if ((journey!.tripCard!.suggestRefreshStaleSkipTodayLabel ?? '')
                .trim()
                .isNotEmpty)
              Text(
                journey!.tripCard!.suggestRefreshStaleSkipTodayLabel!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .refreshSkipSignal(journey!.id),
              child: const Text('Confirm still cannot make pickup'),
            ),
          ],
          if (journey?.tripCard?.canMarkDriverArrived == true) ...[
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markDriverArrivedAtPickup(journey!.id),
              child: const Text('Mark arrived at pickup'),
            ),
          ],
          if (journey?.tripCard?.canClearDriverArrived == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearDriverArrivedAtPickup(journey!.id),
              child: const Text('Clear arrived at pickup'),
            ),
          ],
          if (journey?.tripCard?.canMarkDriverReadyToBoard == true) ...[
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markDriverReadyToBoard(journey!.id),
              child: const Text('Ready for boarding'),
            ),
          ],
          if (journey?.tripCard?.canClearDriverReadyToBoard == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearDriverReadyToBoard(journey!.id),
              child: const Text('Clear ready for boarding'),
            ),
          ],
          if (journey?.tripCard?.canMarkDriverLooking == true) ...[
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markDriverLookingAtPickup(journey!.id),
              child: const Text('Looking for passenger'),
            ),
          ],
          if (journey?.tripCard?.canClearDriverLooking == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearDriverLookingAtPickup(journey!.id),
              child: const Text('Clear looking for passenger'),
            ),
          ],
          if (journey?.tripCard?.canMarkDriverLastCall == true) ...[
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markDriverLastCall(journey!.id),
              child: const Text('Last call at pickup'),
            ),
          ],
          if (journey?.tripCard?.canClearDriverLastCall == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearDriverLastCall(journey!.id),
              child: const Text('Clear last call'),
            ),
          ],
          if (journey?.tripCard?.canMarkJourneyUnderway == true) ...[
            if ((journey!.tripCard!.suggestMarkJourneyUnderwayLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.suggestMarkJourneyUnderway) ...[
              const SizedBox(height: 8),
              Text(
                (journey!.tripCard!.suggestMarkJourneyUnderwayLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.suggestMarkJourneyUnderwayLabel!
                    : 'All travelling colleagues have boarded. Mark commute underway when ready.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markJourneyUnderway(journey!.id),
              child: Text(
                journey!.tripCard!.suggestMarkJourneyUnderway
                    ? 'Confirm commute underway'
                    : 'Mark commute underway',
              ),
            ),
          ],
          if (journey?.tripCard?.canClearJourneyUnderway == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearJourneyUnderway(journey!.id),
              child: const Text('Clear commute underway'),
            ),
          ],
          if (journey?.tripCard?.canMarkArrivedAtWorksite == true) ...[
            if ((journey!.tripCard!.suggestMarkArrivedAtWorksiteLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.suggestMarkArrivedAtWorksite) ...[
              const SizedBox(height: 8),
              Text(
                (journey!.tripCard!.suggestMarkArrivedAtWorksiteLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.suggestMarkArrivedAtWorksiteLabel!
                    : 'Colleagues have marked arrival. Confirm arrived at worksite when ready.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markArrivedAtWorksite(journey!.id),
              child: Text(
                journey!.tripCard!.suggestMarkArrivedAtWorksite
                    ? 'Confirm arrived at worksite'
                    : 'Mark arrived at worksite',
              ),
            ),
          ],
          if (journey?.tripCard?.canClearArrivedAtWorksite == true) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearArrivedAtWorksite(journey!.id),
              child: const Text('Clear arrived at worksite'),
            ),
          ],
          if ((journey?.tripCard?.thanksLabel ?? '').trim().isNotEmpty ||
              (journey?.tripCard?.thanksCount ?? 0) > 0) ...[
            const SizedBox(height: 8),
            Text(
              () {
                final base =
                    (journey!.tripCard!.thanksLabel ?? '').trim().isNotEmpty
                        ? journey!.tripCard!.thanksLabel!
                        : (journey!.tripCard!.thankedByMe
                            ? 'You thanked the driver'
                            : '${journey!.tripCard!.thanksCount} colleague(s) thanked the driver');
                if (!journey!.tripCard!.thankedByMe) return base;
                final age =
                    (journey!.tripCard!.thankedDriverAgeLabel ?? '').trim();
                return age.isEmpty ? base : '$base · $age';
              }(),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (journey!.tripCard!.thankedDriverMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
          if ((journey?.tripCard?.allEligibleThankedLabel ?? '')
                  .trim()
                  .isNotEmpty ||
              journey?.tripCard?.allEligibleThanked == true) ...[
            const SizedBox(height: 8),
            Text(
              (journey!.tripCard!.allEligibleThankedLabel ?? '')
                      .trim()
                      .isNotEmpty
                  ? journey!.tripCard!.allEligibleThankedLabel!
                  : 'Every eligible colleague has thanked the driver',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if ((journey?.tripCard?.thanksPendingLabel ?? '')
              .trim()
              .isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              journey!.tripCard!.thanksPendingLabel!,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (journey?.tripCard?.canThankDriver == true) ...[
            if ((journey!.tripCard!.suggestThankDriverLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.suggestThankDriver) ...[
              const SizedBox(height: 8),
              Text(
                (journey!.tripCard!.suggestThankDriverLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.suggestThankDriverLabel!
                    : (journey!.tripCard!.journeyCompleted
                        ? 'This commute is marked complete. Thank the driver when ready. This is a courtesy signal, not a tip or payment.'
                        : 'Thank the driver for this commute when ready. This is a courtesy signal, not a tip or payment.'),
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .thankDriver(journey!.id),
              child: const Text('Thank the driver'),
            ),
          ],
          if (journey?.tripCard?.canClearThanks == true) ...[
            if ((journey!.tripCard!.thanksWorkingDayNote ?? '')
                .trim()
                .isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                journey!.tripCard!.thanksWorkingDayNote!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearThanks(journey!.id),
              child: const Text('Clear thank-you'),
            ),
          ],
          if ((journey?.tripCard?.suggestCostShareAfterThanksLabel ?? '')
                  .trim()
                  .isNotEmpty ||
              journey?.tripCard?.suggestCostShareAfterThanks == true) ...[
            const SizedBox(height: 8),
            Text(
              (journey!.tripCard!.suggestCostShareAfterThanksLabel ?? '')
                      .trim()
                      .isNotEmpty
                  ? journey!.tripCard!.suggestCostShareAfterThanksLabel!
                  : 'Thanks sent. This Circle has an optional colleague cost-share. Settle outside the app. Not a tip, fare, or driver earnings.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if ((journey!.tripCard!.costShareAgreement ?? '')
                .trim()
                .isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(
                journey!.tripCard!.costShareAgreement!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ],
          if (journey?.tripCard?.suggestRefreshStaleThanks == true) ...[
            const SizedBox(height: 8),
            if ((journey!.tripCard!.suggestRefreshStaleThanksLabel ?? '')
                .trim()
                .isNotEmpty)
              Text(
                journey!.tripCard!.suggestRefreshStaleThanksLabel!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .refreshThanksSignal(journey!.id),
              child: const Text('Confirm thank-you still accurate'),
            ),
          ],
          if (journey?.tripCard?.canMarkJourneyComplete == true) ...[
            if ((journey!.tripCard!.suggestMarkJourneyCompleteLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.suggestMarkJourneyComplete) ...[
              const SizedBox(height: 8),
              Text(
                (journey!.tripCard!.suggestMarkJourneyCompleteLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.suggestMarkJourneyCompleteLabel!
                    : 'Mark this commute complete when ready.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            const SizedBox(height: 8),
            FilledButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .markJourneyComplete(journey!.id),
              child: const Text('Mark commute complete'),
            ),
          ],
          if (journey?.tripCard?.journeyCompleted == true) ...[
            const SizedBox(height: 8),
            Text(
              (journey!.tripCard!.journeyCompletedAgeLabel ?? '')
                      .trim()
                      .isNotEmpty
                  ? 'This commute is marked complete · ${journey!.tripCard!.journeyCompletedAgeLabel}'
                  : 'This commute is marked complete.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if ((journey!.tripCard!.suggestCopyTripSummaryLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.suggestCopyTripSummary) ...[
              const SizedBox(height: 4),
              Text(
                (journey!.tripCard!.suggestCopyTripSummaryLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.suggestCopyTripSummaryLabel!
                    : 'Share this completed trip summary to send the Circle plan outside the app.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
          ],
          if (journey?.tripCard?.canClearJourneyComplete == true) ...[
            if ((journey!.tripCard!.journeyCompleteWorkingDayNote ?? '')
                .trim()
                .isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                journey!.tripCard!.journeyCompleteWorkingDayNote!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ],
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .clearJourneyComplete(journey!.id),
              child: const Text('Clear commute complete'),
            ),
          ],
          if (journey?.tripCard != null &&
              (journey!.tripCard!.canLeaveFeedback ||
                  journey!.tripCard!.feedbackTargets
                      .any((target) => target.alreadySubmitted))) ...[
            const SizedBox(height: 12),
            if ((journey!.tripCard!.feedbackPendingLabel ?? '')
                .trim()
                .isNotEmpty)
              Text(
                journey!.tripCard!.feedbackPendingLabel!,
                style: Theme.of(context).textTheme.bodySmall,
              )
            else if ((journey!.tripCard!.suggestLeaveFeedbackLabel ?? '')
                    .trim()
                    .isNotEmpty ||
                journey!.tripCard!.suggestLeaveFeedback)
              Text(
                (journey!.tripCard!.suggestLeaveFeedbackLabel ?? '')
                        .trim()
                        .isNotEmpty
                    ? journey!.tripCard!.suggestLeaveFeedbackLabel!
                    : 'Share brief commute feedback for colleagues when ready.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.feedbackSubmittedAgeLabel ?? '')
                .trim()
                .isNotEmpty)
              Text(
                'You left commute feedback · ${journey!.tripCard!.feedbackSubmittedAgeLabel}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if ((journey!.tripCard!.feedbackWorkingDayNote ?? '')
                .trim()
                .isNotEmpty)
              Text(
                journey!.tripCard!.feedbackWorkingDayNote!,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if (journey!.tripCard!.feedbackSubmittedMayBeStale)
              Text(
                'This manual signal may be out of date',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if (journey!.tripCard!.suggestRefreshStaleFeedback) ...[
              const SizedBox(height: 8),
              if ((journey!.tripCard!.suggestRefreshStaleFeedbackLabel ?? '')
                  .trim()
                  .isNotEmpty)
                Text(
                  journey!.tripCard!.suggestRefreshStaleFeedbackLabel!,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .refreshFeedbackSignal(journey!.id),
                child: const Text('Confirm all feedback still accurate'),
              ),
            ],
            if (journey!.tripCard!.canClearFeedback) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearFeedback(journeyId: journey!.id),
                child: const Text('Clear all feedback'),
              ),
            ],
            _CommuteFeedbackPanel(
              journeyId: journey!.id,
              targets: journey!.tripCard!.feedbackTargets,
              tagOptions: journey!.tripCard!.feedbackTagOptions,
            ),
          ],
          if (journey?.tripCard?.vehicleDisplay != null ||
              journey?.tripCard?.vehicleSummary != null) ...[
            const SizedBox(height: 4),
            Text(
              journey!.tripCard!.driverFirstName == null
                  ? 'Vehicle: ${journey!.tripCard!.vehicleDisplay ?? journey!.tripCard!.vehicleSummary}'
                  : 'Vehicle: ${journey!.tripCard!.vehicleDisplay ?? journey!.tripCard!.vehicleSummary} (${journey!.tripCard!.driverFirstName})',
            ),
          ],
          if (journey != null &&
              journey!.arrivalTargetMinutes > 0 &&
              journey!.tripCard?.plannedDestinationLabel == null) ...[
            const SizedBox(height: 4),
            Text(
              'Planned worksite arrival: ${formatMinutes(journey!.arrivalTargetMinutes)}',
            ),
          ],
          if (journey?.tripCard?.timingNote != null) ...[
            const SizedBox(height: 8),
            Text(
              journey!.tripCard!.timingNote!,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (journey?.tripCard?.seatFillLabel != null) ...[
            const SizedBox(height: 8),
            Text(journey!.tripCard!.seatFillLabel!),
          ] else if (journey != null) ...[
            const SizedBox(height: 8),
            Text(
              '${journey!.confirmedCount} of ${journey!.memberIds.length} members confirmed for tomorrow',
            ),
          ],
          if ((journey?.tripCard?.confirmedLabel ?? '').trim().isNotEmpty ||
              (journey?.tripCard?.confirmedCount ?? 0) > 0) ...[
            const SizedBox(height: 4),
            Text(
              (journey!.tripCard!.confirmedLabel ?? '').trim().isNotEmpty
                  ? journey!.tripCard!.confirmedLabel!
                  : (journey!.tripCard!.confirmedByMe
                      ? 'You are confirmed · ${journey!.tripCard!.confirmedCount} member(s) confirmed for this journey'
                      : '${journey!.tripCard!.confirmedCount} member(s) confirmed for this journey'),
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if ((journey?.tripCard?.awaitingConfirmationLabel ?? '')
                  .trim()
                  .isNotEmpty ||
              (journey?.tripCard?.awaitingConfirmationCount ?? 0) > 0) ...[
            const SizedBox(height: 4),
            Text(
              (journey!.tripCard!.awaitingConfirmationLabel ?? '')
                      .trim()
                      .isNotEmpty
                  ? journey!.tripCard!.awaitingConfirmationLabel!
                  : (journey!.tripCard!.awaitingConfirmationByMe
                      ? 'You have not confirmed yet · ${journey!.tripCard!.awaitingConfirmationCount} member(s) still to confirm'
                      : '${journey!.tripCard!.awaitingConfirmationCount} member(s) have not confirmed yet'),
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
          if (journey?.tripCard?.summaryCopy != null &&
              journey!.tripCard!.summaryCopy!.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            if (journey!.tripCard!.suggestCopyTripSummary) ...[
              FilledButton(
                onPressed: () => shareTripSummary(
                  context,
                  summaryCopy: journey!.tripCard!.summaryCopy!,
                  completed: true,
                ),
                child: const Text('Share completed trip summary'),
              ),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () async {
                  await Clipboard.setData(
                    ClipboardData(text: journey!.tripCard!.summaryCopy!),
                  );
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text(
                        'Completed trip summary copied. Times remain the Circle plan, not live traffic ETA.',
                      ),
                    ),
                  );
                },
                child: const Text('Copy completed trip summary'),
              ),
            ] else
              OutlinedButton(
                onPressed: () async {
                  await Clipboard.setData(
                    ClipboardData(text: journey!.tripCard!.summaryCopy!),
                  );
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text(
                        'Trip summary copied. Times remain the Circle plan, not live traffic ETA.',
                      ),
                    ),
                  );
                },
                child: const Text('Copy trip summary'),
              ),
          ],
        ],
      ),
    ),
  );
  }
}

/// Journey-only opt-in approximate peer pins (coarsened; not continuous home GPS).
class _JourneyLocationShareSection extends ConsumerStatefulWidget {
  const _JourneyLocationShareSection({required this.journey});

  final JourneyOccurrence journey;

  @override
  ConsumerState<_JourneyLocationShareSection> createState() =>
      _JourneyLocationShareSectionState();
}

class _JourneyLocationShareSectionState
    extends ConsumerState<_JourneyLocationShareSection> {
  JourneyLocationShares _shares = const JourneyLocationShares(
    sharingByMe: false,
    pins: [],
  );
  bool _loading = true;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  @override
  void didUpdateWidget(covariant _JourneyLocationShareSection oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.journey.id != widget.journey.id) {
      _reload();
    }
  }

  Future<void> _reload() async {
    setState(() => _loading = true);
    final shares = await ref
        .read(appControllerProvider.notifier)
        .loadJourneyLocationShares(widget.journey.id);
    if (!mounted) return;
    setState(() {
      _shares = shares;
      _loading = false;
    });
  }

  Future<void> _toggleShare(bool enable) async {
    setState(() => _busy = true);
    final notifier = ref.read(appControllerProvider.notifier);
    JourneyLocationShares? next;
    if (enable) {
      final trip = widget.journey.tripCard;
      final coords = await notifier.resolveShareCoordinates(
        fallbackLatitude: trip?.meetingPlaceApproxLatitude,
        fallbackLongitude: trip?.meetingPlaceApproxLongitude,
      );
      next = await notifier.shareJourneyLocation(
        journeyId: widget.journey.id,
        latitude: coords.latitude,
        longitude: coords.longitude,
      );
      if (mounted && next != null && !coords.fromDevice) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Shared from your city or pickup landmark. Allow location for a fresher approximate pin.',
            ),
          ),
        );
      }
    } else {
      next = await notifier.clearJourneyLocationShare(widget.journey.id);
    }
    if (!mounted) return;
    setState(() {
      if (next != null) _shares = next;
      _busy = false;
    });
  }

  Future<void> _refreshMyShare() async {
    if (!_shares.sharingByMe) {
      await _reload();
      return;
    }
    setState(() => _busy = true);
    final notifier = ref.read(appControllerProvider.notifier);
    final trip = widget.journey.tripCard;
    final coords = await notifier.resolveShareCoordinates(
      fallbackLatitude: trip?.meetingPlaceApproxLatitude,
      fallbackLongitude: trip?.meetingPlaceApproxLongitude,
    );
    final next = await notifier.shareJourneyLocation(
      journeyId: widget.journey.id,
      latitude: coords.latitude,
      longitude: coords.longitude,
    );
    if (!mounted) return;
    setState(() {
      if (next != null) _shares = next;
      _busy = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final backendOn = ref.watch(backendModeEnabledProvider);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Colleague locations',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
            ),
            const SizedBox(height: 4),
            Text(
              'Optional for this journey only. Pins are approximate and coarsened. Exact home addresses are never shared.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
            ),
            const SizedBox(height: 12),
            if (!backendOn)
              const Text(
                'Turn on backend mode to share approximate location with Circle colleagues on this commute.',
              )
            else if (_loading)
              const Center(child: CircularProgressIndicator())
            else ...[
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Share my approximate location'),
                subtitle: Text(
                  _shares.sharingByMe
                      ? 'Visible to Circle colleagues until you stop or the journey completes'
                      : 'One-shot device location when allowed, otherwise city or pickup; coarsened for privacy',
                ),
                value: _shares.sharingByMe,
                onChanged: _busy ? null : _toggleShare,
              ),
              Wrap(
                spacing: 8,
                children: [
                  TextButton.icon(
                    onPressed: _busy ? null : _reload,
                    icon: const Icon(Icons.refresh),
                    label: const Text('Refresh colleague pins'),
                  ),
                  if (_shares.sharingByMe)
                    TextButton.icon(
                      onPressed: _busy ? null : _refreshMyShare,
                      icon: const Icon(Icons.my_location),
                      label: const Text('Update my pin'),
                    ),
                  TextButton.icon(
                    onPressed: () => context.push(
                      '/map?journeyId=${Uri.encodeQueryComponent(widget.journey.id)}',
                    ),
                    icon: const Icon(Icons.map),
                    label: const Text('Open city map'),
                  ),
                ],
              ),
              if (_shares.pins.isEmpty)
                const Text('No colleagues are sharing location on this journey yet.')
              else
                for (final pin in _shares.pins)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: ProfileAvatar(initials: pin.initials),
                    title: Text(pin.isMe ? '${pin.firstName} (you)' : pin.firstName),
                    subtitle: Text(
                      'Approx ${pin.approxLatitude.toStringAsFixed(3)}, ${pin.approxLongitude.toStringAsFixed(3)}',
                    ),
                    trailing: IconButton(
                      tooltip: 'Open in Maps',
                      onPressed: () => openPickupInMaps(
                        context,
                        latitude: pin.approxLatitude,
                        longitude: pin.approxLongitude,
                        label: '${pin.firstName} approximate location',
                      ),
                      icon: const Icon(Icons.map_outlined),
                    ),
                  ),
            ],
          ],
        ),
      ),
    );
  }
}

class _ActionCentre extends ConsumerWidget {
  const _ActionCentre({
    required this.pendingIncoming,
    required this.circleJoinRequests,
    required this.journey,
  });

  final int pendingIncoming;
  final int circleJoinRequests;
  final JourneyOccurrence? journey;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final needsConfirmation =
        journey?.attendance.any(
          (item) =>
              item.profileId == ref.watch(appControllerProvider).profile?.id &&
              item.status == JourneyAttendanceStatus.confirmed,
        ) ==
        false;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Action centre',
              style: Theme.of(
                context,
              ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 10),
            if (journey != null && needsConfirmation)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.fact_check_outlined),
                title: const Text('Confirm tomorrow’s journey'),
                trailing: FilledButton(
                  onPressed: () => ref
                      .read(appControllerProvider.notifier)
                      .setJourneyAttendance(
                        journey!.id,
                        JourneyAttendanceStatus.confirmed,
                      ),
                  child: const Text('Confirm'),
                ),
              ),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.inbox_outlined),
              title: Text(
                pendingIncoming + circleJoinRequests == 0
                    ? 'No requests waiting'
                    : 'Respond to ${pendingIncoming + circleJoinRequests} requests',
              ),
              onTap: () => context.go('/requests'),
            ),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.edit_calendar_outlined),
              title: const Text('Keep your Friday schedule up to date'),
              onTap: () => context.push('/commute/edit'),
            ),
          ],
        ),
      ),
    );
  }
}

class _CommuteFeedbackPanel extends ConsumerStatefulWidget {
  const _CommuteFeedbackPanel({
    required this.journeyId,
    required this.targets,
    required this.tagOptions,
  });

  final String journeyId;
  final List<CommuteFeedbackTarget> targets;
  final List<CommuteFeedbackTagOption> tagOptions;

  @override
  ConsumerState<_CommuteFeedbackPanel> createState() =>
      _CommuteFeedbackPanelState();
}

class _CommuteFeedbackPanelState
    extends ConsumerState<_CommuteFeedbackPanel> {
  String? _selectedProfileId;
  final Set<String> _selectedTags = <String>{};

  String _doneFeedbackLine(CommuteFeedbackTarget target) {
    final age = (target.submittedAgeLabel ?? '').trim();
    final base = age.isEmpty
        ? 'Feedback sent for ${target.firstName}'
        : 'Feedback sent for ${target.firstName} · $age';
    if (target.submittedMayBeStale) {
      return '$base · may be out of date';
    }
    return base;
  }

  @override
  Widget build(BuildContext context) {
    final pending = widget.targets
        .where((target) => !target.alreadySubmitted)
        .toList();
    final done = widget.targets
        .where((target) => target.alreadySubmitted)
        .toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Commute feedback',
          style: Theme.of(context).textTheme.titleSmall,
        ),
        Text(
          'Leave behavioural tags for colleagues after arrival. This is not a star rating.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
        if (done.isNotEmpty) ...[
          const SizedBox(height: 6),
          for (final target in done) ...[
            Text(
              _doneFeedbackLine(target),
              style: Theme.of(context).textTheme.bodySmall,
            ),
            if (target.tagLabels.isNotEmpty)
              Text(
                'Tags: ${target.tagLabels.join(', ')}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
            if (target.canChangeTags) ...[
              const SizedBox(height: 4),
              OutlinedButton(
                onPressed: () {
                  setState(() {
                    _selectedProfileId = target.profileId;
                    _selectedTags
                      ..clear()
                      ..addAll(target.tags.take(3));
                  });
                },
                child: Text('Change tags for ${target.firstName}'),
              ),
            ],
            if (target.suggestRefreshStale) ...[
              const SizedBox(height: 4),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .refreshFeedbackSignal(
                      widget.journeyId,
                      aboutProfileId: target.profileId,
                    ),
                child: Text(
                  'Confirm still accurate for ${target.firstName}',
                ),
              ),
            ],
            if (target.canClear) ...[
              const SizedBox(height: 4),
              OutlinedButton(
                onPressed: () => ref
                    .read(appControllerProvider.notifier)
                    .clearFeedback(
                      journeyId: widget.journeyId,
                      aboutProfileId: target.profileId,
                    ),
                child: Text('Clear feedback for ${target.firstName}'),
              ),
              const SizedBox(height: 4),
            ],
          ],
        ],
        if (pending.isNotEmpty) ...[
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final target in pending)
                ChoiceChip(
                  label: Text(target.firstName),
                  selected: _selectedProfileId == target.profileId,
                  onSelected: (selected) {
                    setState(() {
                      _selectedProfileId =
                          selected ? target.profileId : null;
                      _selectedTags.clear();
                    });
                  },
                ),
            ],
          ),
        ],
        if (_selectedProfileId != null) ...[
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final option in widget.tagOptions)
                FilterChip(
                  label: Text(option.label),
                  selected: _selectedTags.contains(option.id),
                  onSelected: (selected) {
                    setState(() {
                      if (selected) {
                        if (_selectedTags.length >= 3) return;
                        _selectedTags.add(option.id);
                      } else {
                        _selectedTags.remove(option.id);
                      }
                    });
                  },
                ),
            ],
          ),
          const SizedBox(height: 8),
          FilledButton(
            onPressed: _selectedTags.isEmpty
                ? null
                : () async {
                    final aboutProfileId = _selectedProfileId!;
                    await ref
                        .read(appControllerProvider.notifier)
                        .submitCommuteFeedback(
                          journeyId: widget.journeyId,
                          aboutProfileId: aboutProfileId,
                          tags: _selectedTags.toList(),
                        );
                    if (!mounted) return;
                    setState(() {
                      _selectedProfileId = null;
                      _selectedTags.clear();
                    });
                  },
            child: Text(
              widget.targets.any(
                    (target) =>
                        target.profileId == _selectedProfileId &&
                        target.alreadySubmitted,
                  )
                  ? 'Update feedback'
                  : 'Send feedback',
            ),
          ),
        ],
      ],
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.icon,
    required this.value,
    required this.label,
    required this.onTap,
  });
  final IconData icon;
  final String value;
  final String label;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Card(
    child: InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: Theme.of(context).colorScheme.primary),
            const SizedBox(height: 18),
            Text(
              value,
              style: Theme.of(
                context,
              ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
            ),
            Text(label, maxLines: 2),
          ],
        ),
      ),
    ),
  );
}
