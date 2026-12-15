import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../data/models/app_state.dart';
import '../state/providers.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preference = ref.watch(appControllerProvider).themePreference;
    final backendModeEnabled = ref.watch(backendModeEnabledProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Appearance',
            style: Theme.of(
              context,
            ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: SegmentedButton<AppThemePreference>(
                expandedInsets: EdgeInsets.zero,
                segments: const [
                  ButtonSegment(
                    value: AppThemePreference.system,
                    label: Text('System'),
                    icon: Icon(Icons.brightness_auto_rounded),
                  ),
                  ButtonSegment(
                    value: AppThemePreference.light,
                    label: Text('Light'),
                    icon: Icon(Icons.light_mode_outlined),
                  ),
                  ButtonSegment(
                    value: AppThemePreference.dark,
                    label: Text('Dark'),
                    icon: Icon(Icons.dark_mode_outlined),
                  ),
                ],
                selected: {preference},
                onSelectionChanged: (value) => ref
                    .read(appControllerProvider.notifier)
                    .setTheme(value.first),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: SwitchListTile(
              secondary: const Icon(Icons.motion_photos_off_outlined),
              title: const Text('Reduce map motion'),
              subtitle: const Text(
                'Keep city-map meeting pins still instead of pulsing after you set a pickup',
              ),
              value: ref.watch(reduceMapMotionProvider),
              onChanged: (value) async {
                await ref.read(mapMotionPrefsProvider).save(value);
                ref.read(mapMotionRevisionProvider.notifier).bump();
              },
            ),
          ),
          const SizedBox(height: 24),
          Text(
            'Prototype',
            style: Theme.of(
              context,
            ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.shield_outlined),
                  title: const Text('Safety and privacy'),
                  subtitle: const Text(
                    'Understand what Coleggo does and does not verify',
                  ),
                  trailing: const Icon(Icons.arrow_forward_rounded),
                  onTap: () => context.push('/safety'),
                ),
                if (backendModeEnabled) ...[
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.link_rounded),
                    title: const Text('Linked accounts'),
                    subtitle: const Text(
                      'Connect Google, Apple or Microsoft to this account',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/linked-accounts'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.insights_outlined),
                    title: const Text('Corridor efficiency'),
                    subtitle: const Text(
                      'Employer-safe fill, confirmation and capacity hints',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/efficiency'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.groups_outlined),
                    title: const Text('Capacity hints'),
                    subtitle: const Text(
                      'Organiser view of under-served corridors and seat gaps',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/capacity-hints'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.schedule_send_outlined),
                    title: const Text('Facilitator jobs'),
                    subtitle: const Text(
                      'Generate journeys, open confirmations and expire requests',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/facilitator-jobs'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.handshake_outlined),
                    title: const Text('Reliability signals'),
                    subtitle: const Text(
                      'Behavioural journey signals, not character judgements',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/reliability'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.speed_outlined),
                    title: const Text('API reliability'),
                    subtitle: const Text(
                      'SLO snapshot, error budget and recent audit events',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/slo'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.fact_check_outlined),
                    title: const Text('Validation notes'),
                    subtitle: const Text(
                      'Facilitator checklist for prototype sessions',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/validation-notes'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.notifications_active_outlined),
                    title: const Text('Mock push deliveries'),
                    subtitle: const Text(
                      'Inspect quiet hours and mock provider deliveries',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/push-deliveries'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.vpn_key_outlined),
                    title: const Text('Workplace invitation'),
                    subtitle: const Text(
                      'View or rotate the employer invitation code',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/workplace-invitation'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.mark_email_read_outlined),
                    title: const Text('Verification renewal'),
                    subtitle: const Text(
                      'Check expiry and renew workplace domain verification',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/verification-renewal'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.privacy_tip_outlined),
                    title: const Text('Privacy and retention'),
                    subtitle: const Text(
                      'Export data, legal hold status and staging retention',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/privacy-data'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.sync),
                    title: const Text('Sync from server'),
                    subtitle: const Text(
                      'Refresh circles, journeys, requests and notifications',
                    ),
                    onTap: () async {
                      await ref
                          .read(appControllerProvider.notifier)
                          .syncFromServer();
                      if (!context.mounted) return;
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Server data refreshed.')),
                      );
                    },
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.cloud_upload_outlined),
                    title: const Text('Offline outbox'),
                    subtitle: Text(
                      '${ref.read(appControllerProvider.notifier).pendingOfflineWrites()} pending write(s). Inspect, flush or discard queued actions.',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/offline-outbox'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.bug_report_outlined),
                    title: const Text('Telemetry diagnostics'),
                    subtitle: const Text(
                      'Inspect crash intake, diagnostics and mock OTEL spans',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/telemetry-diagnostics'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.flag_outlined),
                    title: const Text('Moderation queue'),
                    subtitle: const Text(
                      'Review flagged Circle messages for your worksite',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/moderation-queue'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.report_outlined),
                    title: const Text('Incident queue'),
                    subtitle: const Text(
                      'Acknowledge or escalate worksite commuting incidents',
                    ),
                    trailing: const Icon(Icons.arrow_forward_rounded),
                    onTap: () => context.push('/incident-queue'),
                  ),
                ],
                const Divider(height: 1),
                ListTile(
                  leading: Icon(
                    Icons.restart_alt_rounded,
                    color: Theme.of(context).colorScheme.error,
                  ),
                  title: Text(
                    'Reset prototype data',
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.error,
                    ),
                  ),
                  subtitle: const Text(
                    'Clear local progress and return to onboarding',
                  ),
                  onTap: () => _confirmReset(context, ref),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.logout_rounded),
                  title: const Text('Sign out'),
                  subtitle: const Text(
                    'Leave this session and return to account sign-in',
                  ),
                  onTap: () => _confirmSignOut(context, ref),
                ),
                if (backendModeEnabled) ...[
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.phonelink_erase_outlined),
                    title: const Text('Sign out everywhere'),
                    subtitle: const Text(
                      'End all Coleggo sessions on every device, then return to sign-in',
                    ),
                    onTap: () => _confirmSignOutEverywhere(context, ref),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.download_outlined),
                    title: const Text('Export my data'),
                    subtitle: const Text(
                      'Open privacy tools for export, legal hold and retention',
                    ),
                    onTap: () => context.push('/privacy-data'),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: Icon(
                      Icons.delete_forever_outlined,
                      color: Theme.of(context).colorScheme.error,
                    ),
                    title: Text(
                      'Delete account',
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                      ),
                    ),
                    subtitle: const Text(
                      'Permanently delete your server account and its data',
                    ),
                    onTap: () => _confirmAccountDeletion(context, ref),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _confirmReset(BuildContext context, WidgetRef ref) async {
    final reset =
        await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text('Reset Coleggo?'),
            content: const Text(
              'This clears your local prototype profile, commute and requests. It cannot be undone.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Keep my data'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Reset'),
              ),
            ],
          ),
        ) ??
        false;
    if (!reset) return;
    await ref.read(appControllerProvider.notifier).reset();
    if (context.mounted) context.go('/onboarding');
  }

  Future<void> _confirmSignOut(BuildContext context, WidgetRef ref) async {
    final signOut =
        await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text('Sign out?'),
            content: const Text(
              'This ends your session on this device and returns you to account sign-in. Your workplace selection is kept. Account deletion is a separate action.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Stay signed in'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Sign out'),
              ),
            ],
          ),
        ) ??
        false;
    if (!signOut) return;
    await ref.read(appControllerProvider.notifier).signOut();
    if (context.mounted) context.go('/auth');
  }

  Future<void> _confirmSignOutEverywhere(
    BuildContext context,
    WidgetRef ref,
  ) async {
    final signOut =
        await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text('Sign out everywhere?'),
            content: const Text(
              'This ends every Coleggo session for your account, including other phones or browsers. You will need to sign in again on each device. Your workplace selection on this device is kept.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Stay signed in'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Sign out everywhere'),
              ),
            ],
          ),
        ) ??
        false;
    if (!signOut) return;
    await ref.read(appControllerProvider.notifier).signOutEverywhere();
    if (context.mounted) context.go('/auth');
  }

  Future<void> _confirmAccountDeletion(
    BuildContext context,
    WidgetRef ref,
  ) async {
    final delete =
        await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text('Delete your account?'),
            content: const Text(
              'This permanently deletes your server account, profile, memberships, requests, journeys and notifications. This cannot be undone.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(context).pop(false),
                child: const Text('Cancel'),
              ),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: Theme.of(context).colorScheme.error,
                  foregroundColor: Theme.of(context).colorScheme.onError,
                ),
                onPressed: () => Navigator.of(context).pop(true),
                child: const Text('Delete account'),
              ),
            ],
          ),
        ) ??
        false;
    if (!delete) return;

    final deleted = await ref
        .read(appControllerProvider.notifier)
        .deleteAccount();
    if (!context.mounted) return;
    if (deleted) {
      context.go('/onboarding');
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your account has been deleted.')),
      );
      return;
    }
    final error = ref.read(appControllerProvider).errorMessage;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(error ?? 'Your account could not be deleted.')),
    );
  }
}

class SafetyScreen extends StatelessWidget {
  const SafetyScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Safety and privacy')),
    body: ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.primaryContainer,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.health_and_safety_rounded, size: 38),
              const SizedBox(height: 12),
              Text(
                'Travel thoughtfully',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Coleggo helps verified colleagues discover compatible commute patterns. It is not a taxi, identity or safeguarding service.',
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        const _SafetyItem(
          Icons.domain_verification_outlined,
          'What workplace verification means',
          'It confirms access to a workplace email or invitation. It does not confirm a person’s character, identity documents or employment status.',
        ),
        const _SafetyItem(
          Icons.no_crash_outlined,
          'Driver responsibility',
          'Coleggo does not verify driving ability, licences, vehicle condition or insurance. Drivers remain responsible for their vehicle, licence and insurance.',
        ),
        const _SafetyItem(
          Icons.policy_outlined,
          'Prototype limitations',
          'Coleggo does not verify criminal history, identity documents, driving licences or insurance in this prototype.',
        ),
        const _SafetyItem(
          Icons.location_on_outlined,
          'Meet in public',
          'Choose a safe, well-lit public pickup point. Avoid sharing an exact home address until you are comfortable and it is genuinely necessary.',
        ),
        const _SafetyItem(
          Icons.visibility_off_outlined,
          'Private by default',
          'Before mutual acceptance, Coleggo shows broad areas and corridors only. Telephone numbers, private emails, precise coordinates and daily movement histories are not displayed.',
        ),
      ],
    ),
  );
}

class _SafetyItem extends StatelessWidget {
  const _SafetyItem(this.icon, this.title, this.body);
  final IconData icon;
  final String title;
  final String body;
  @override
  Widget build(BuildContext context) => Card(
    margin: const EdgeInsets.only(bottom: 12),
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: Theme.of(context).colorScheme.primary),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Text(body),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
