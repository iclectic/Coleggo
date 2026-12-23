import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/formatters.dart';
import '../../core/utils/open_commute_directions.dart';
import '../../core/utils/open_pickup_maps.dart';
import '../../core/utils/open_worksite_maps.dart';
import '../../core/widgets/profile_avatar.dart';
import '../../data/models/commute_circle.dart';
import '../../data/models/commute_request.dart';
import '../../data/models/journey.dart';
import '../../data/models/meeting_place.dart';
import '../../data/models/world_city.dart';
import '../state/providers.dart';

class CircleDetailsScreen extends ConsumerWidget {
  const CircleDetailsScreen({required this.circleId, super.key});
  final String circleId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(appControllerProvider);
    final circle = state.circles
        .where((item) => item.id == circleId)
        .firstOrNull;
    if (circle == null) {
      return const Scaffold(body: Center(child: Text('Circle not found.')));
    }
    final profileId = state.profile?.id;
    final membership = circle.members
        .where((member) => member.profileId == profileId)
        .firstOrNull;
    final isMember = membership != null;
    final pendingJoin = state.commuteRequests.any(
      (request) =>
          request.circleId == circle.id &&
          request.requesterProfileId == profileId &&
          request.type == CommuteRequestType.joinCircle &&
          request.isActive,
    );
    final journey = state.journeys
        .where((item) => item.circleId == circle.id)
        .firstOrNull;
    final workplaces = ref.watch(workplaceRepositoryProvider);
    final worksite = circle.worksiteId.isEmpty
        ? null
        : workplaces.findWorksite(circle.worksiteId);
    final worksiteName = worksite?.name ?? 'Worksite';
    String? workplaceName;
    if (circle.worksiteId.isNotEmpty) {
      for (final workplace in workplaces.getWorkplaces()) {
        if (workplace.worksites.any((site) => site.id == circle.worksiteId)) {
          workplaceName = workplace.name;
          break;
        }
      }
    }
    final isOrganiser = membership?.role == CircleMemberRole.primaryDriver;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Commute Circle'),
        actions: [
          if (isMember)
            IconButton(
              tooltip: 'Attendance summary',
              onPressed: () =>
                  context.push('/circles/${circle.id}/attendance'),
              icon: const Icon(Icons.fact_check_outlined),
            ),
          if (isMember)
            IconButton(
              tooltip: 'Report an incident',
              onPressed: () => context.push('/circles/${circle.id}/incident'),
              icon: const Icon(Icons.report_outlined),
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
                circle.name,
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                circle.hasMappedPublicLandmark
                    ? '$worksiteName · ${circle.meetingPointArea} (mapped public landmark)'
                    : '$worksiteName · ${circle.meetingPointArea}',
              ),
              if ((circle.pickupRecognitionNote ?? '').trim().isNotEmpty) ...[
                const SizedBox(height: 6),
                Text('Pickup tip: ${circle.pickupRecognitionNote}'),
              ],
              const SizedBox(height: 12),
              Text(
                'Public pickup stops',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 4),
                Text(
                  'Seat check: ${circle.members.where((member) => member.status == CircleParticipationStatus.active).length} active members.',
                ),
              if (circle.pickupStops.isEmpty)
                const Padding(
                  padding: EdgeInsets.only(top: 6),
                  child: Text('This Circle still uses one public meeting point.'),
                )
              else
                for (final stop in circle.pickupStops)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: CircleAvatar(child: Text('${stop.sequence}')),
                    title: Text(stop.label),
                    subtitle: Text(
                      membership?.pickupStopId == stop.id
                          ? 'Your pickup stop'
                          : 'Public pickup only',
                    ),
                    trailing: isMember
                        ? TextButton(
                            onPressed: () => ref
                                .read(appControllerProvider.notifier)
                                .choosePickupStop(
                                  circleId: circle.id,
                                  pickupStopId: stop.id,
                                ),
                            child: const Text('Use this stop'),
                          )
                        : null,
                  ),
              if (isOrganiser)
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton(
                    onPressed: () async {
                      final controller = TextEditingController();
                      final label = await showDialog<String>(
                        context: context,
                        builder: (context) => AlertDialog(
                          title: const Text('Add public pickup stop'),
                          content: TextField(
                            controller: controller,
                            decoration: const InputDecoration(
                              labelText: 'Public place name',
                            ),
                          ),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.pop(context),
                              child: const Text('Cancel'),
                            ),
                            FilledButton(
                              onPressed: () => Navigator.pop(
                                context,
                                controller.text.trim(),
                              ),
                              child: const Text('Add'),
                            ),
                          ],
                        ),
                      );
                      controller.dispose();
                      if (label == null || label.length < 3) return;
                      final labels = [
                        if (circle.pickupStops.isEmpty) circle.meetingPointArea,
                        ...circle.pickupStops.map((stop) => stop.label),
                        label,
                      ];
                      await ref
                          .read(appControllerProvider.notifier)
                          .replacePickupStops(
                            circleId: circle.id,
                            labels: labels,
                          );
                    },
                    child: const Text('Add public pickup stop'),
                  ),
                ),
              if ((worksiteName.trim().isNotEmpty &&
                      worksiteName != 'Worksite') ||
                  circle.hasMappedPublicLandmark) ...[
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    if (worksiteName.trim().isNotEmpty &&
                        worksiteName != 'Worksite')
                      OutlinedButton(
                        onPressed: () => openWorksiteInMaps(
                          context,
                          worksiteName: worksiteName,
                          workplaceName: workplaceName,
                          latitude: journey?.tripCard?.worksiteApproxLatitude ??
                              worksite?.approxLatitude,
                          longitude:
                              journey?.tripCard?.worksiteApproxLongitude ??
                                  worksite?.approxLongitude,
                        ),
                        child: Text(
                          (journey?.tripCard?.hasMappedWorksite == true ||
                                  worksite?.hasMappedPublicPin == true)
                              ? 'Open worksite pin in Maps'
                              : 'Open worksite in Maps',
                        ),
                      ),
                    if (circle.hasMappedPublicLandmark)
                      OutlinedButton(
                        onPressed: () => openPickupInMaps(
                          context,
                          latitude: circle.meetingPlaceApproxLatitude!,
                          longitude: circle.meetingPlaceApproxLongitude!,
                          label: circle.meetingPointArea,
                        ),
                        child: const Text('Open pickup in Maps'),
                      ),
                    if (circle.hasMappedPublicLandmark &&
                        worksiteName.trim().isNotEmpty &&
                        worksiteName != 'Worksite')
                      OutlinedButton(
                        onPressed: () => openCommuteDirectionsInMaps(
                          context,
                          originLatitude: circle.meetingPlaceApproxLatitude!,
                          originLongitude: circle.meetingPlaceApproxLongitude!,
                          originLabel: circle.meetingPointArea,
                          worksiteName: worksiteName,
                          workplaceName: workplaceName,
                          destinationLatitude:
                              journey?.tripCard?.worksiteApproxLatitude ??
                                  worksite?.approxLatitude,
                          destinationLongitude:
                              journey?.tripCard?.worksiteApproxLongitude ??
                                  worksite?.approxLongitude,
                        ),
                        child: const Text('Directions to worksite'),
                      ),
                  ],
                ),
              ],
              if (circle.costShareAgreement != null) ...[
                const SizedBox(height: 8),
                Text(
                  _costShareLabel(circle),
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
              const SizedBox(height: 16),
              _SummaryPanel(circle: circle),
              if (isOrganiser) ...[
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    OutlinedButton(
                      onPressed: () => ref
                          .read(appControllerProvider.notifier)
                          .pauseCircle(circle.id),
                      child: const Text('Pause circle'),
                    ),
                    OutlinedButton(
                      onPressed: () => ref
                          .read(appControllerProvider.notifier)
                          .resumeCircle(circle.id),
                      child: const Text('Resume circle'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        var band = circle.corridorBand ?? 'medium';
                        Map<String, dynamic>? suggestion = await ref
                            .read(appControllerProvider.notifier)
                            .loadCostShareSuggestion(
                              circle.id,
                              corridorBand: band,
                            );
                        if (!context.mounted) return;
                        if (suggestion == null) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Cost-share suggestion is available in backend mode.',
                              ),
                            ),
                          );
                          return;
                        }
                        final decision = await showDialog<String>(
                          context: context,
                          builder: (context) => StatefulBuilder(
                            builder: (context, setDialogState) {
                              final amount =
                                  ((suggestion?['amountPence'] as num?) ??
                                      0) /
                                  100;
                              return AlertDialog(
                                title: const Text('Optional cost-share'),
                                content: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text(
                                      'Pick a rough corridor band. This is a colleague share of running costs, not a fare.',
                                    ),
                                    const SizedBox(height: 12),
                                    Wrap(
                                      spacing: 8,
                                      children: [
                                        for (final option in const [
                                          ('short', 'Short'),
                                          ('medium', 'Medium'),
                                          ('long', 'Long'),
                                        ])
                                          ChoiceChip(
                                            label: Text(option.$2),
                                            selected: band == option.$1,
                                            onSelected: (selected) async {
                                              if (!selected) return;
                                              band = option.$1;
                                              final next = await ref
                                                  .read(
                                                    appControllerProvider
                                                        .notifier,
                                                  )
                                                  .loadCostShareSuggestion(
                                                    circle.id,
                                                    corridorBand: band,
                                                  );
                                              setDialogState(() {
                                                suggestion = next ?? suggestion;
                                              });
                                            },
                                          ),
                                      ],
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      'Suggested £${amount.toStringAsFixed(2)} per journey between colleagues.\n\n'
                                      '${suggestion?['disclaimer'] ?? ''}',
                                    ),
                                  ],
                                ),
                                actions: [
                                  if (circle.costShareAgreement != null)
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(context, 'clear'),
                                      child: const Text('Clear'),
                                    ),
                                  TextButton(
                                    onPressed: () =>
                                        Navigator.pop(context, 'cancel'),
                                    child: const Text('Cancel'),
                                  ),
                                  FilledButton(
                                    onPressed: () =>
                                        Navigator.pop(context, 'apply'),
                                    child: const Text('Apply suggestion'),
                                  ),
                                ],
                              );
                            },
                          ),
                        );
                        if (decision == 'clear') {
                          await ref
                              .read(appControllerProvider.notifier)
                              .applyCostShareSuggestion(
                                circleId: circle.id,
                                clear: true,
                              );
                        } else if (decision == 'apply') {
                          await ref
                              .read(appControllerProvider.notifier)
                              .applyCostShareSuggestion(
                                circleId: circle.id,
                                corridorBand: band,
                                agreement:
                                    suggestion?['agreement'] as String?,
                                amountPence:
                                    (suggestion?['amountPence'] as num?)
                                        ?.toInt(),
                              );
                        }
                      },
                      child: const Text('Suggest cost-share'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        final controller = TextEditingController(
                          text: circle.meetingPointArea,
                        );
                        final notifier =
                            ref.read(appControllerProvider.notifier);
                        final preferredCity = notifier.loadPreferredCity();
                        final landmarkCityId =
                            landmarkCityIdFor(preferredCity);
                        var suggestions = landmarkCityId == null
                            ? const <MeetingPlaceSuggestion>[]
                            : await notifier.searchMeetingPlaces(
                                cityId: landmarkCityId,
                                region: preferredCity.countryCode,
                              );
                        if (!context.mounted) {
                          controller.dispose();
                          return;
                        }
                        final selection =
                            await showDialog<Map<String, String?>>(
                          context: context,
                          builder: (context) {
                            String? selectedPlaceId = circle.meetingPlaceId;
                            return StatefulBuilder(
                              builder: (context, setDialogState) {
                                return AlertDialog(
                                  title: const Text('Public meeting point'),
                                  content: SizedBox(
                                    width: 420,
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        const Text(
                                          'Use a public landmark colleagues already know. Do not enter a home address, flat number or private driveway.',
                                        ),
                                        const SizedBox(height: 12),
                                        TextField(
                                          controller: controller,
                                          decoration: const InputDecoration(
                                            hintText:
                                                'Station forecourt, not a home address',
                                          ),
                                          autofocus: true,
                                          textCapitalization:
                                              TextCapitalization.sentences,
                                          onChanged: (value) async {
                                            selectedPlaceId = null;
                                            final next = landmarkCityId == null
                                                ? const <MeetingPlaceSuggestion>[]
                                                : await notifier
                                                    .searchMeetingPlaces(
                                                    query: value,
                                                    cityId: landmarkCityId,
                                                    region: preferredCity
                                                        .countryCode,
                                                  );
                                            setDialogState(() {
                                              suggestions = next;
                                            });
                                          },
                                        ),
                                        if (suggestions.isNotEmpty) ...[
                                          const SizedBox(height: 12),
                                          Text(
                                            'Public pickups near ${preferredCity.name}',
                                          ),
                                          const SizedBox(height: 8),
                                          ConstrainedBox(
                                            constraints: const BoxConstraints(
                                              maxHeight: 260,
                                            ),
                                            child: ListView.builder(
                                              shrinkWrap: true,
                                              itemCount: suggestions.length,
                                              itemBuilder: (context, index) {
                                                final place =
                                                    suggestions[index];
                                                return ListTile(
                                                  dense: true,
                                                  contentPadding:
                                                      EdgeInsets.zero,
                                                  title: Text(place.label),
                                                  subtitle: Text(
                                                    place.locality,
                                                  ),
                                                  onTap: () {
                                                    Navigator.pop(
                                                      context,
                                                      {
                                                        'label': place.label,
                                                        'id': place.id,
                                                      },
                                                    );
                                                  },
                                                );
                                              },
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                  actions: [
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(context),
                                      child: const Text('Cancel'),
                                    ),
                                    FilledButton(
                                      onPressed: () => Navigator.pop(
                                        context,
                                        {
                                          'label': controller.text.trim(),
                                          'id': selectedPlaceId,
                                        },
                                      ),
                                      child: const Text('Save'),
                                    ),
                                  ],
                                );
                              },
                            );
                          },
                        );
                        controller.dispose();
                        if (selection == null) return;
                        final label = selection['label']?.trim() ?? '';
                        final meetingPlaceId = selection['id'];
                        if (label.length < 3) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Meeting point needs at least three characters.',
                              ),
                            ),
                          );
                          return;
                        }
                        final lower = label.toLowerCase();
                        final looksPrivate = RegExp(
                              r'\b(flat|apartment|apt\.?|house|driveway|door)\b',
                            ).hasMatch(lower) ||
                            RegExp(r'^\d+\s').hasMatch(label);
                        if (looksPrivate) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Choose a public landmark instead of a private address.',
                              ),
                            ),
                          );
                          return;
                        }
                        await ref
                            .read(appControllerProvider.notifier)
                            .updateCircleDetails(
                              circleId: circle.id,
                              meetingPointLabel: label,
                              meetingPlaceId: meetingPlaceId,
                            );
                      },
                      child: const Text('Edit meeting point'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        final controller = TextEditingController(
                          text: circle.pickupRecognitionNote ?? '',
                        );
                        final decision = await showDialog<String>(
                          context: context,
                          builder: (context) => AlertDialog(
                            title: const Text('Pickup recognition tip'),
                            content: Column(
                              mainAxisSize: MainAxisSize.min,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Short public cue so colleagues recognise the right person or vehicle at pickup. Do not include a home address.',
                                ),
                                const SizedBox(height: 12),
                                TextField(
                                  controller: controller,
                                  decoration: const InputDecoration(
                                    hintText:
                                        'Grey hatchback near the ticket hall',
                                  ),
                                  autofocus: true,
                                  maxLength: 120,
                                  textCapitalization:
                                      TextCapitalization.sentences,
                                ),
                              ],
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(context),
                                child: const Text('Cancel'),
                              ),
                              if ((circle.pickupRecognitionNote ?? '')
                                  .trim()
                                  .isNotEmpty)
                                TextButton(
                                  onPressed: () =>
                                      Navigator.pop(context, 'clear'),
                                  child: const Text('Clear'),
                                ),
                              FilledButton(
                                onPressed: () =>
                                    Navigator.pop(context, 'save'),
                                child: const Text('Save'),
                              ),
                            ],
                          ),
                        );
                        final note = controller.text.trim();
                        controller.dispose();
                        if (decision == null) return;
                        if (decision == 'clear') {
                          await ref
                              .read(appControllerProvider.notifier)
                              .updateCircleDetails(
                                circleId: circle.id,
                                clearPickupRecognitionNote: true,
                              );
                          return;
                        }
                        if (note.length < 3) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Pickup tip needs at least three characters.',
                              ),
                            ),
                          );
                          return;
                        }
                        final lower = note.toLowerCase();
                        final looksPrivate = RegExp(
                              r'\b(flat|apartment|apt\.?|house|driveway|door|postcode)\b',
                            ).hasMatch(lower) ||
                            RegExp(r'^\d+\s').hasMatch(note);
                        if (looksPrivate) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Use a public recognition tip, not a private address detail.',
                              ),
                            ),
                          );
                          return;
                        }
                        await ref
                            .read(appControllerProvider.notifier)
                            .updateCircleDetails(
                              circleId: circle.id,
                              pickupRecognitionNote: note,
                            );
                      },
                      child: const Text('Edit pickup tip'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        final controller = TextEditingController(
                          text: '${circle.availableSeats}',
                        );
                        final memberCount = circle.members.length;
                        final next = await showDialog<int>(
                          context: context,
                          builder: (context) => AlertDialog(
                            title: const Text('Adjust seats'),
                            content: TextField(
                              controller: controller,
                              keyboardType: TextInputType.number,
                              decoration: InputDecoration(
                                labelText: 'Seats (1 to 8)',
                                helperText:
                                    'At least $memberCount to keep current members.',
                              ),
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(context),
                                child: const Text('Cancel'),
                              ),
                              FilledButton(
                                onPressed: () {
                                  final parsed = int.tryParse(
                                    controller.text.trim(),
                                  );
                                  Navigator.pop(context, parsed);
                                },
                                child: const Text('Save'),
                              ),
                            ],
                          ),
                        );
                        controller.dispose();
                        if (next == null) return;
                        if (next < 1 || next > 8 || next < memberCount) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(
                                next < memberCount
                                    ? 'Seats cannot be below the current $memberCount members.'
                                    : 'Choose between 1 and 8 seats.',
                              ),
                            ),
                          );
                          return;
                        }
                        await ref
                            .read(appControllerProvider.notifier)
                            .updateCircleDetails(
                              circleId: circle.id,
                              seats: next,
                            );
                      },
                      child: const Text('Adjust seats'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        final selected = {...circle.days};
                        final saved = await showDialog<bool>(
                          context: context,
                          builder: (context) => StatefulBuilder(
                            builder: (context, setDialogState) => AlertDialog(
                              title: const Text('Commuting days'),
                              content: Column(
                                mainAxisSize: MainAxisSize.min,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'Days are departure-start days. For overnight windows, pick the evening the journey leaves (for example Friday for a Friday night into Saturday morning corridor).',
                                  ),
                                  const SizedBox(height: 12),
                                  Wrap(
                                    spacing: 8,
                                    runSpacing: 8,
                                    children: [
                                      for (final entry
                                          in weekdayLabels.entries)
                                        FilterChip(
                                          label: Text(entry.value),
                                          selected:
                                              selected.contains(entry.key),
                                          onSelected: (value) {
                                            setDialogState(() {
                                              if (value) {
                                                selected.add(entry.key);
                                              } else {
                                                selected.remove(entry.key);
                                              }
                                            });
                                          },
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                              actions: [
                                TextButton(
                                  onPressed: () =>
                                      Navigator.pop(context, false),
                                  child: const Text('Cancel'),
                                ),
                                FilledButton(
                                  onPressed: () =>
                                      Navigator.pop(context, true),
                                  child: const Text('Save'),
                                ),
                              ],
                            ),
                          ),
                        );
                        if (saved != true) return;
                        if (selected.isEmpty) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Choose at least one commuting day.',
                              ),
                            ),
                          );
                          return;
                        }
                        final days = selected.toList()..sort();
                        await ref
                            .read(appControllerProvider.notifier)
                            .updateCircleDetails(
                              circleId: circle.id,
                              days: days,
                            );
                      },
                      child: const Text('Edit commuting days'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        var start = circle.departureWindowStartMinutes;
                        var end = circle.departureWindowEndMinutes;
                        final saved = await showDialog<bool>(
                          context: context,
                          builder: (context) => StatefulBuilder(
                            builder: (context, setDialogState) => AlertDialog(
                              title: const Text('Departure window'),
                              content: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Text(
                                    'Public corridor timing only. Exact home leave times are not stored here. If the end is earlier than the start, the window runs overnight.',
                                  ),
                                  const SizedBox(height: 12),
                                  ListTile(
                                    contentPadding: EdgeInsets.zero,
                                    title: const Text('Starts'),
                                    trailing: TextButton(
                                      onPressed: () async {
                                        final picked = await showTimePicker(
                                          context: context,
                                          initialTime: TimeOfDay(
                                            hour: start ~/ 60,
                                            minute: start % 60,
                                          ),
                                        );
                                        if (picked == null) return;
                                        setDialogState(() {
                                          start =
                                              picked.hour * 60 + picked.minute;
                                        });
                                      },
                                      child: Text(formatMinutes(start)),
                                    ),
                                  ),
                                  ListTile(
                                    contentPadding: EdgeInsets.zero,
                                    title: const Text('Ends'),
                                    trailing: TextButton(
                                      onPressed: () async {
                                        final picked = await showTimePicker(
                                          context: context,
                                          initialTime: TimeOfDay(
                                            hour: end ~/ 60,
                                            minute: end % 60,
                                          ),
                                        );
                                        if (picked == null) return;
                                        setDialogState(() {
                                          end =
                                              picked.hour * 60 + picked.minute;
                                        });
                                      },
                                      child: Text(formatMinutes(end)),
                                    ),
                                  ),
                                ],
                              ),
                              actions: [
                                TextButton(
                                  onPressed: () =>
                                      Navigator.pop(context, false),
                                  child: const Text('Cancel'),
                                ),
                                FilledButton(
                                  onPressed: () =>
                                      Navigator.pop(context, true),
                                  child: const Text('Save'),
                                ),
                              ],
                            ),
                          ),
                        );
                        if (saved != true) return;
                        if (end == start) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Choose a different end time so the window has a length.',
                              ),
                            ),
                          );
                          return;
                        }
                        await ref
                            .read(appControllerProvider.notifier)
                            .updateCircleDetails(
                              circleId: circle.id,
                              departureWindow:
                                  formatDepartureWindow(start, end),
                            );
                      },
                      child: const Text('Edit departure window'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        var start =
                            circle.returnDepartureWindowStartMinutes ?? 17 * 60;
                        var end =
                            circle.returnDepartureWindowEndMinutes ??
                            17 * 60 + 20;
                        final saved = await showDialog<String>(
                          context: context,
                          builder: (context) => StatefulBuilder(
                            builder: (context, setDialogState) => AlertDialog(
                              title: const Text('Ride home'),
                              content: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Text(
                                    'Optional return from the worksite to the public meeting point. Exact home drop-offs are not stored.',
                                  ),
                                  const SizedBox(height: 12),
                                  ListTile(
                                    contentPadding: EdgeInsets.zero,
                                    title: const Text('Starts'),
                                    trailing: TextButton(
                                      onPressed: () async {
                                        final picked = await showTimePicker(
                                          context: context,
                                          initialTime: TimeOfDay(
                                            hour: start ~/ 60,
                                            minute: start % 60,
                                          ),
                                        );
                                        if (picked == null) return;
                                        setDialogState(() {
                                          start =
                                              picked.hour * 60 + picked.minute;
                                        });
                                      },
                                      child: Text(formatMinutes(start)),
                                    ),
                                  ),
                                  ListTile(
                                    contentPadding: EdgeInsets.zero,
                                    title: const Text('Ends'),
                                    trailing: TextButton(
                                      onPressed: () async {
                                        final picked = await showTimePicker(
                                          context: context,
                                          initialTime: TimeOfDay(
                                            hour: end ~/ 60,
                                            minute: end % 60,
                                          ),
                                        );
                                        if (picked == null) return;
                                        setDialogState(() {
                                          end =
                                              picked.hour * 60 + picked.minute;
                                        });
                                      },
                                      child: Text(formatMinutes(end)),
                                    ),
                                  ),
                                ],
                              ),
                              actions: [
                                TextButton(
                                  onPressed: () =>
                                      Navigator.pop(context, 'clear'),
                                  child: const Text('Clear'),
                                ),
                                TextButton(
                                  onPressed: () =>
                                      Navigator.pop(context, 'cancel'),
                                  child: const Text('Cancel'),
                                ),
                                FilledButton(
                                  onPressed: () =>
                                      Navigator.pop(context, 'save'),
                                  child: const Text('Save'),
                                ),
                              ],
                            ),
                          ),
                        );
                        if (saved == null || saved == 'cancel') return;
                        if (saved == 'clear') {
                          await ref
                              .read(appControllerProvider.notifier)
                              .updateCircleDetails(
                                circleId: circle.id,
                                clearReturnRide: true,
                              );
                          return;
                        }
                        if (end == start) {
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Choose a different end time so the window has a length.',
                              ),
                            ),
                          );
                          return;
                        }
                        await ref
                            .read(appControllerProvider.notifier)
                            .updateCircleDetails(
                              circleId: circle.id,
                              returnDepartureWindow: formatDepartureWindow(
                                start,
                                end,
                              ),
                            );
                      },
                      child: const Text('Edit ride home'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        final candidates = circle.members
                            .where(
                              (member) =>
                                  member.role !=
                                      CircleMemberRole.primaryDriver &&
                                  member.status ==
                                      CircleParticipationStatus.active,
                            )
                            .toList();
                        if (candidates.isEmpty) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Add an active passenger before nominating a backup driver.',
                              ),
                            ),
                          );
                          return;
                        }
                        final selected = await showDialog<String>(
                          context: context,
                          builder: (context) => SimpleDialog(
                            title: const Text('Nominate backup driver'),
                            children: [
                              const Padding(
                                padding: EdgeInsets.fromLTRB(24, 0, 24, 12),
                                child: Text(
                                  'Choose a Circle member who can cover when the primary driver cannot travel. This is behavioural coverage, not a safety rating.',
                                ),
                              ),
                              for (final member in candidates)
                                SimpleDialogOption(
                                  onPressed: () => Navigator.pop(
                                    context,
                                    member.profileId,
                                  ),
                                  child: Text(
                                    _memberDisplayName(
                                      ref,
                                      member.profileId,
                                      profileId,
                                    ),
                                  ),
                                ),
                              SimpleDialogOption(
                                onPressed: () => Navigator.pop(context),
                                child: const Text('Cancel'),
                              ),
                            ],
                          ),
                        );
                        if (selected == null) return;
                        await ref
                            .read(appControllerProvider.notifier)
                            .nominateCircleBackupDriver(
                              circleId: circle.id,
                              profileId: selected,
                            );
                      },
                      child: const Text('Nominate backup'),
                    ),
                    OutlinedButton(
                      onPressed: () async {
                        final candidates = circle.members
                            .where(
                              (member) =>
                                  member.profileId != profileId &&
                                  member.status ==
                                      CircleParticipationStatus.active,
                            )
                            .toList();
                        if (candidates.isEmpty) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                'Add another active member before transferring organiser responsibility.',
                              ),
                            ),
                          );
                          return;
                        }
                        final selected = await showDialog<String>(
                          context: context,
                          builder: (context) => SimpleDialog(
                            title: const Text('Transfer organiser'),
                            children: [
                              const Padding(
                                padding: EdgeInsets.fromLTRB(24, 0, 24, 12),
                                child: Text(
                                  'Pass organiser responsibility to another Circle member before you leave. You become a passenger after the transfer.',
                                ),
                              ),
                              for (final member in candidates)
                                SimpleDialogOption(
                                  onPressed: () => Navigator.pop(
                                    context,
                                    member.profileId,
                                  ),
                                  child: Text(
                                    _memberDisplayName(
                                      ref,
                                      member.profileId,
                                      profileId,
                                    ),
                                  ),
                                ),
                              SimpleDialogOption(
                                onPressed: () => Navigator.pop(context),
                                child: const Text('Cancel'),
                              ),
                            ],
                          ),
                        );
                        if (selected == null) return;
                        await ref
                            .read(appControllerProvider.notifier)
                            .transferCircleOrganiser(
                              circleId: circle.id,
                              profileId: selected,
                            );
                      },
                      child: const Text('Transfer organiser'),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 16),
              if (journey != null) _JourneyConfirmation(journey: journey),
              if (journey != null) const SizedBox(height: 16),
              if (journey != null) _BackupPlan(journey: journey),
              if (journey != null) const SizedBox(height: 16),
              _Section(
                title: 'Members',
                child: Column(
                  children: [
                    for (final member in circle.members)
                      _MemberRow(member: member, currentProfileId: profileId),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              _Section(
                title: 'Circle rules',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    for (final rule in circle.rules)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(Icons.check_rounded, size: 18),
                            const SizedBox(width: 8),
                            Expanded(child: Text(rule)),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              _Section(
                title: 'Messaging',
                child: _MessagingAccess(circle: circle, membership: membership),
              ),
              const SizedBox(height: 16),
              _Section(
                title: 'Recent activity',
                child: Column(
                  children: [
                    for (final activity in circle.activity)
                      ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.history_rounded),
                        title: Text(activity.label),
                        subtitle: Text(
                          '${activity.createdAt.day}/${activity.createdAt.month}/${activity.createdAt.year}',
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              if (!isMember)
                FilledButton.icon(
                  onPressed: pendingJoin
                      ? null
                      : () => ref
                            .read(appControllerProvider.notifier)
                            .requestToJoinCircle(circle.id),
                  icon: const Icon(Icons.group_add_outlined),
                  label: Text(
                    pendingJoin ? 'Join request sent' : 'Request to join',
                  ),
                )
              else ...[
                FilledButton.tonalIcon(
                  onPressed: () => ref
                      .read(appControllerProvider.notifier)
                      .pauseCircleParticipation(
                        circle.id,
                        membership.status == CircleParticipationStatus.active,
                      ),
                  icon: Icon(
                    membership.status == CircleParticipationStatus.active
                        ? Icons.pause_circle_outline_rounded
                        : Icons.play_circle_outline_rounded,
                  ),
                  label: Text(
                    membership.status == CircleParticipationStatus.active
                        ? 'Pause participation'
                        : 'Resume participation',
                  ),
                ),
                const SizedBox(height: 10),
                OutlinedButton.icon(
                  onPressed: () => ref
                      .read(appControllerProvider.notifier)
                      .leaveCircle(circle.id),
                  icon: const Icon(Icons.logout_rounded),
                  label: const Text('Leave circle'),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _MessagingAccess extends ConsumerWidget {
  const _MessagingAccess({required this.circle, required this.membership});

  final CommuteCircle circle;
  final CircleMember? membership;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activeMember = membership?.status == CircleParticipationStatus.active;
    if (!activeMember) {
      return const Text(
        'Secure messaging becomes available after your circle membership is accepted and active. It is not available for public discovery.',
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Message accepted circle members about meeting-point details and confirmation questions. This prototype stores messages locally and does not provide real-time chat.',
        ),
        const SizedBox(height: 12),
        FilledButton.icon(
          onPressed: () async {
            final threadId = await ref
                .read(appControllerProvider.notifier)
                .openCircleThread(circle.id);
            if (context.mounted && threadId != null) {
              context.push('/messages/$threadId');
            }
          },
          icon: const Icon(Icons.lock_outline_rounded),
          label: const Text('Open secure messages'),
        ),
      ],
    );
  }
}

class _SummaryPanel extends StatelessWidget {
  const _SummaryPanel({required this.circle});
  final CommuteCircle circle;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Wrap(
        spacing: 10,
        runSpacing: 10,
        children: [
          _DetailChip(
            icon: Icons.calendar_month_outlined,
            label: formatDays(circle.days),
          ),
          _DetailChip(
            icon: Icons.schedule_rounded,
            label:
                '${formatMinutes(circle.departureWindowStartMinutes)} to ${formatMinutes(circle.departureWindowEndMinutes)}'
                '${isOvernightDepartureWindow(circle.departureWindowStartMinutes, circle.departureWindowEndMinutes) ? ' (overnight)' : ''}',
          ),
          _DetailChip(
            icon: Icons.home_outlined,
            label: circle.hasReturnRide
                ? 'Ride home ${formatMinutes(circle.returnDepartureWindowStartMinutes!)} to ${formatMinutes(circle.returnDepartureWindowEndMinutes!)}'
                : 'No ride home set',
          ),
          _DetailChip(
            icon: Icons.flag_outlined,
            label: 'Arrive by ${formatMinutes(circle.arrivalTargetMinutes)}',
          ),
          _DetailChip(
            icon: Icons.event_seat_outlined,
            label: '${circle.availableSeats} seat remaining',
          ),
          _DetailChip(
            icon: Icons.work_outline_rounded,
            label: circle.state.name,
          ),
        ],
      ),
    ),
  );
}

class _JourneyConfirmation extends ConsumerWidget {
  const _JourneyConfirmation({required this.journey});
  final JourneyOccurrence journey;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(appControllerProvider);
    final profileId = state.profile?.id;
    final attendance = journey.attendance
        .where((item) => item.profileId == profileId)
        .firstOrNull;
    final summary =
        '${journey.confirmedCount} of ${journey.memberIds.length} members confirmed for tomorrow.';
    return _Section(
      title: 'Next journey',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(summary, style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          Text(
            '${journey.isReturnRide ? 'Ride home' : 'To the worksite'} · ${formatMinutes(journey.departureWindowStartMinutes)} to ${formatMinutes(journey.departureWindowEndMinutes)} · ${journey.status.label}',
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            children: [
              ChoiceChip(
                label: const Text('I am travelling'),
                selected:
                    attendance?.status == JourneyAttendanceStatus.confirmed,
                onSelected: (_) => ref
                    .read(appControllerProvider.notifier)
                    .setJourneyAttendance(
                      journey.id,
                      JourneyAttendanceStatus.confirmed,
                    ),
              ),
              ChoiceChip(
                label: const Text('Not travelling'),
                selected:
                    attendance?.status == JourneyAttendanceStatus.notTravelling,
                onSelected: (_) => ref
                    .read(appControllerProvider.notifier)
                    .setJourneyAttendance(
                      journey.id,
                      JourneyAttendanceStatus.notTravelling,
                    ),
              ),
              ChoiceChip(
                label: const Text('Unsure'),
                selected:
                    attendance?.status == JourneyAttendanceStatus.undecided,
                onSelected: (_) => ref
                    .read(appControllerProvider.notifier)
                    .setJourneyAttendance(
                      journey.id,
                      JourneyAttendanceStatus.undecided,
                    ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _BackupPlan extends ConsumerWidget {
  const _BackupPlan({required this.journey});
  final JourneyOccurrence journey;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profiles = ref.watch(profileRepositoryProvider);
    final primary = profiles.getById(journey.backupPlan.primaryDriverId);
    final backupId = journey.backupPlan.backupDriverId;
    final backup = backupId == null ? null : profiles.getById(backupId);
    final cancelled = journey.status == JourneyStatus.cancelled;
    return _Section(
      title: 'Backup plan',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _DriverLine(label: 'Primary driver', name: primary.firstName),
          _DriverLine(
            label: 'Backup driver',
            name: backup?.firstName ?? 'Not chosen yet',
          ),
          if (journey.backupPlan.cancellationDeadline case final deadline?) ...[
            const SizedBox(height: 8),
            Text(
              'Cancellation deadline: ${formatMinutes(deadline.hour * 60 + deadline.minute)}',
            ),
          ],
          const SizedBox(height: 10),
          Text(
            journey.backupPlan.publicTransportNote ??
                'Public transport alternatives will be added later.',
          ),
          if (!cancelled) ...[
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: () => ref
                  .read(appControllerProvider.notifier)
                  .cancelJourney(journey.id),
              icon: const Icon(Icons.cancel_outlined),
              label: const Text('Emergency cancellation'),
            ),
          ] else ...[
            const SizedBox(height: 14),
            Text(
              'Cancelled. ${journey.cancellation?.affectedProfileIds.length ?? 0} passengers affected.',
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 10),
            Text(
              'Suggested compatible backup drivers',
              style: Theme.of(context).textTheme.labelLarge,
            ),
            const SizedBox(height: 8),
            for (final candidateId in journey.backupPlan.alternativeMatchIds)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: ProfileAvatar(
                  initials: profiles.getById(candidateId).initials,
                ),
                title: Text(profiles.getById(candidateId).firstName),
                trailing: FilledButton(
                  onPressed: () => ref
                      .read(appControllerProvider.notifier)
                      .selectBackupDriver(journey.id, candidateId),
                  child: const Text('Choose'),
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _DriverLine extends StatelessWidget {
  const _DriverLine({required this.label, required this.name});
  final String label;
  final String name;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 6),
    child: Row(
      children: [
        const Icon(Icons.person_pin_circle_outlined, size: 20),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            '$label: $name',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
      ],
    ),
  );
}

class _MemberRow extends ConsumerWidget {
  const _MemberRow({required this.member, required this.currentProfileId});
  final CircleMember member;
  final String? currentProfileId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isCurrentUser = member.profileId == currentProfileId;
    final profile = isCurrentUser
        ? null
        : ref.watch(profileRepositoryProvider).getById(member.profileId);
    final name = isCurrentUser ? 'You' : profile!.firstName;
    final initials = isCurrentUser ? 'YO' : profile!.initials;
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: ProfileAvatar(initials: initials),
      title: Text(name),
      subtitle: Text('${member.role.label} · ${member.status.label}'),
      trailing: member.role == CircleMemberRole.backupDriver
          ? const Tooltip(
              message: 'Backup driver for disruption',
              child: Icon(Icons.alt_route_rounded),
            )
          : null,
    );
  }
}

class _DetailChip extends StatelessWidget {
  const _DetailChip({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) => Chip(
    avatar: Icon(icon, size: 18),
    label: Text(label),
    visualDensity: VisualDensity.compact,
  );
}

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.child});
  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: Theme.of(
              context,
            ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    ),
  );
}

String _memberDisplayName(
  WidgetRef ref,
  String memberProfileId,
  String? currentProfileId,
) {
  if (memberProfileId == currentProfileId) return 'You';
  return ref.read(profileRepositoryProvider).getById(memberProfileId).firstName;
}

String _costShareLabel(CommuteCircle circle) {
  final agreement = circle.costShareAgreement ?? '';
  final amountPence = circle.costShareAmountPence;
  if (amountPence == null) {
    return 'Cost-share: $agreement';
  }
  final amount = (amountPence / 100).toStringAsFixed(2);
  return 'Cost-share: $agreement ($amount per journey, colleagues only)';
}

extension on JourneyStatus {
  String get label => switch (this) {
    JourneyStatus.scheduled => 'Scheduled',
    JourneyStatus.awaitingConfirmation => 'Awaiting confirmation',
    JourneyStatus.confirmed => 'Confirmed',
    JourneyStatus.completed => 'Completed',
    JourneyStatus.cancelled => 'Cancelled',
    JourneyStatus.missed => 'Missed',
    JourneyStatus.archived => 'Archived',
  };
}

extension on CircleMemberRole {
  String get label => switch (this) {
    CircleMemberRole.primaryDriver => 'Primary driver',
    CircleMemberRole.backupDriver => 'Backup driver',
    CircleMemberRole.passenger => 'Passenger',
  };
}

extension on CircleParticipationStatus {
  String get label => switch (this) {
    CircleParticipationStatus.active => 'Active',
    CircleParticipationStatus.paused => 'Paused',
  };
}
