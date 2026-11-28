import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/providers.dart';

class PushDeliveriesScreen extends ConsumerStatefulWidget {
  const PushDeliveriesScreen({super.key});

  @override
  ConsumerState<PushDeliveriesScreen> createState() =>
      _PushDeliveriesScreenState();
}

class _PushDeliveriesScreenState extends ConsumerState<PushDeliveriesScreen> {
  bool _loading = true;
  List<Map<String, dynamic>> _deliveries = const [];
  Map<String, dynamic>? _preferences;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  Future<void> _refresh() async {
    final notifier = ref.read(appControllerProvider.notifier);
    final deliveries = await notifier.loadPushDeliveries();
    final prefs = await notifier.loadQuietHoursPreferences();
    if (!mounted) return;
    setState(() {
      _deliveries = deliveries;
      _preferences = prefs;
      _loading = false;
    });
  }

  Future<void> _sendTest() async {
    final ok = await ref.read(appControllerProvider.notifier).sendTestPush();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? 'Test push recorded in the mock provider.'
              : 'Test push could not be sent.',
        ),
      ),
    );
    await _refresh();
  }

  Future<void> _saveQuietHours({required bool enabled}) async {
    final ok = await ref.read(appControllerProvider.notifier).saveQuietHours(
          startMinutes: enabled ? 22 * 60 : null,
          endMinutes: enabled ? 7 * 60 : null,
        );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? (enabled
                  ? 'Quiet hours set to 22:00 to 07:00.'
                  : 'Quiet hours cleared.')
              : 'Quiet hours could not be saved.',
        ),
      ),
    );
    await _refresh();
  }

  @override
  Widget build(BuildContext context) {
    final quietEnabled = _preferences?['quietHoursStart'] != null &&
        _preferences?['quietHoursEnd'] != null;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mock push deliveries'),
        actions: [
          IconButton(
            tooltip: 'Send test push',
            onPressed: _sendTest,
            icon: const Icon(Icons.notification_add_outlined),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Text(
                  'Pilot inspection of the mock push provider. Real FCM/APNs remain deferred.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Quiet hours (22:00 to 07:00)'),
                  subtitle: const Text(
                    'Deferred deliveries are still logged with quietHoursDeferred.',
                  ),
                  value: quietEnabled,
                  onChanged: (value) => _saveQuietHours(enabled: value),
                ),
                const SizedBox(height: 8),
                Text(
                  'Recent deliveries',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                if (_deliveries.isEmpty)
                  const Padding(
                    padding: EdgeInsets.only(top: 12),
                    child: Text('No mock deliveries yet.'),
                  )
                else
                  ..._deliveries.map(
                    (item) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(item['title'] as String? ?? 'Push'),
                      subtitle: Text(
                        '${item['type'] ?? 'type'} · '
                        '${item['quietHoursDeferred'] == true ? 'deferred' : 'sent'} · '
                        '${item['body'] ?? ''}',
                      ),
                    ),
                  ),
              ],
            ),
    );
  }
}
