import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/privacy_notice.dart';
import '../../core/widgets/profile_avatar.dart';
import '../../core/widgets/workplace_badge.dart';
import '../state/providers.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(appControllerProvider);
    final profile = state.profile!;
    final workplaces = ref.watch(workplaceRepositoryProvider);
    final workplace = workplaces.findWorkplace(profile.workplaceId);
    final worksite = workplaces.findWorksite(profile.worksiteId);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile'),
        actions: [
          IconButton(
            onPressed: () => context.push('/settings'),
            icon: const Icon(Icons.settings_outlined),
            tooltip: 'Settings',
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            maxWidth: AppConstants.maxFormWidth,
          ),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
            children: [
              Center(
                child: Column(
                  children: [
                    ProfileAvatar(initials: profile.initials, radius: 45),
                    const SizedBox(height: 14),
                    Text(
                      profile.firstName,
                      style: Theme.of(context).textTheme.headlineSmall
                          ?.copyWith(fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 8),
                    const WorkplaceBadge(),
                  ],
                ),
              ),
              const SizedBox(height: 28),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    children: [
                      _Item(
                        Icons.apartment_rounded,
                        'Workplace',
                        '${workplace?.name ?? 'Workplace'} · ${worksite?.name ?? 'Worksite'}',
                      ),
                      _Item(
                        Icons.near_me_outlined,
                        'Approximate area',
                        profile.homeArea,
                      ),
                      _Item(
                        Icons.swap_horiz_rounded,
                        'Commute role',
                        profile.role.label,
                      ),
                      _Item(
                        Icons.calendar_month_outlined,
                        'Commuting days',
                        formatDays(profile.days),
                      ),
                      _Item(
                        Icons.schedule_rounded,
                        'Preferred times',
                        '${formatMinutes(profile.arrivalMinutes)} arrival · ${formatMinutes(profile.departureMinutes)} departure',
                      ),
                      if (profile.shiftPattern case final shift?)
                        _Item(
                          Icons.work_history_outlined,
                          'Shift pattern',
                          '${shift.name} · ${shift.dayType.name}',
                        ),
                      if (profile.vehicleDisplay != null)
                        _Item(
                          Icons.directions_car_outlined,
                          'Vehicle',
                          profile.vehicleDisplay!,
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    children: [
                      _Item(
                        Icons.place_outlined,
                        'Meeting preference',
                        profile.prefersPublicMeetingPoints
                            ? 'Public meeting points preferred'
                            : 'Agree meeting points case by case',
                      ),
                      _Item(
                        Icons.record_voice_over_outlined,
                        'Commute preference',
                        profile.quietCommute
                            ? 'Quiet commute preferred'
                            : profile.conversationWelcome
                            ? 'Conversation welcome'
                            : 'No preference set',
                      ),
                      if (profile.accessibilityRequirements.isNotEmpty)
                        _Item(
                          Icons.accessible_forward_outlined,
                          'Practical requirement',
                          profile.accessibilityRequirements
                              .where(
                                (requirement) => requirement.publiclyVisible,
                              )
                              .map((requirement) => requirement.publicSummary)
                              .join(', '),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const PrivacyNotice(compact: true),
              const SizedBox(height: 16),
              Builder(
                builder: (context) {
                  ref.watch(preferredCityRevisionProvider);
                  final cityName = ref
                      .read(appControllerProvider.notifier)
                      .loadPreferredCity()
                      .name;
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      OutlinedButton.icon(
                        onPressed: () => context.push('/city'),
                        icon: const Icon(Icons.public),
                        label: Text('Your city · $cityName'),
                      ),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: () => context.push('/map'),
                        icon: const Icon(Icons.map),
                        label: Text('City map · $cityName'),
                      ),
                    ],
                  );
                },
              ),
              const SizedBox(height: 12),
              FilledButton.tonalIcon(
                onPressed: () => context.push('/setup'),
                icon: const Icon(Icons.edit_outlined),
                label: const Text('Edit profile and commute'),
              ),
              if (ref.watch(backendModeEnabledProvider)) ...[
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () => context.push('/verification-renewal'),
                  icon: const Icon(Icons.mark_email_read_outlined),
                  label: const Text('Renew workplace verification'),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () => context.push('/reliability'),
                  icon: const Icon(Icons.handshake_outlined),
                  label: const Text('View reliability signals'),
                ),
              ],
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: () => context.push('/safety'),
                icon: const Icon(Icons.health_and_safety_outlined),
                label: const Text('Safety and privacy information'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Item extends StatelessWidget {
  const _Item(this.icon, this.label, this.value);
  final IconData icon;
  final String label;
  final String value;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 16),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: Theme.of(context).textTheme.labelMedium),
              Text(value, style: const TextStyle(fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      ],
    ),
  );
}
