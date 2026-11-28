import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/utils/formatters.dart';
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
  Map<String, dynamic>? _providerStatus;
  String _providerName = 'mock';
  int _startMinutes = 22 * 60;
  int _endMinutes = 7 * 60;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  Future<void> _refresh() async {
    final notifier = ref.read(appControllerProvider.notifier);
    final inspection = await notifier.loadPushInspection();
    final prefs = await notifier.loadQuietHoursPreferences();
    final status = await notifier.loadPushProviderStatus();
    if (!mounted) return;
    setState(() {
      _deliveries =
          (inspection['deliveries'] as List<dynamic>? ?? const [])
              .cast<Map<String, dynamic>>();
      _providerName = inspection['provider'] as String? ?? 'mock';
      _preferences = prefs;
      _providerStatus = status ??
          (inspection['status'] is Map<String, dynamic>
              ? inspection['status'] as Map<String, dynamic>
              : null);
      final start = prefs?['quietHoursStart'];
      final end = prefs?['quietHoursEnd'];
      if (start is num) _startMinutes = start.toInt();
      if (end is num) _endMinutes = end.toInt();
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
              ? 'Test push recorded by the active provider.'
              : 'Test push could not be sent.',
        ),
      ),
    );
    await _refresh();
  }

  Future<void> _saveQuietHours({required bool enabled}) async {
    final ok = await ref.read(appControllerProvider.notifier).saveQuietHours(
          startMinutes: enabled ? _startMinutes : null,
          endMinutes: enabled ? _endMinutes : null,
        );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? (enabled
                  ? 'Quiet hours set to ${_quietHoursLabel()}.'
                  : 'Quiet hours cleared.')
              : 'Quiet hours could not be saved.',
        ),
      ),
    );
    await _refresh();
  }

  Future<void> _pickStart() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(
        hour: _startMinutes ~/ 60,
        minute: _startMinutes % 60,
      ),
      helpText: 'Quiet hours start',
    );
    if (picked == null) return;
    setState(() => _startMinutes = picked.hour * 60 + picked.minute);
    final quietEnabled = _preferences?['quietHoursStart'] != null &&
        _preferences?['quietHoursEnd'] != null;
    if (quietEnabled) await _saveQuietHours(enabled: true);
  }

  Future<void> _pickEnd() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(
        hour: _endMinutes ~/ 60,
        minute: _endMinutes % 60,
      ),
      helpText: 'Quiet hours end',
    );
    if (picked == null) return;
    setState(() => _endMinutes = picked.hour * 60 + picked.minute);
    final quietEnabled = _preferences?['quietHoursStart'] != null &&
        _preferences?['quietHoursEnd'] != null;
    if (quietEnabled) await _saveQuietHours(enabled: true);
  }

  String _quietHoursLabel() {
    final range =
        '${formatMinutes(_startMinutes)} to ${formatMinutes(_endMinutes)}';
    if (isOvernightDepartureWindow(_startMinutes, _endMinutes)) {
      return '$range (overnight)';
    }
    return range;
  }

  @override
  Widget build(BuildContext context) {
    final quietEnabled = _preferences?['quietHoursStart'] != null &&
        _preferences?['quietHoursEnd'] != null;
    final note = _providerStatus?['note'] as String? ??
        'Pilot inspection of the push provider. Real FCM/APNs need credentials.';
    return Scaffold(
      appBar: AppBar(
        title: const Text('Push deliveries'),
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
                  note,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 8),
                Text(
                  'Active provider: $_providerName'
                  '${_providerStatus?['configured'] != null ? ' (configured: ${_providerStatus!['configured']})' : ''}',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    quietEnabled
                        ? 'Quiet hours (${_quietHoursLabel()})'
                        : 'Quiet hours',
                  ),
                  subtitle: const Text(
                    'Deferred deliveries are still logged with quietHoursDeferred. If the end is earlier than the start, quiet hours run overnight.',
                  ),
                  value: quietEnabled,
                  onChanged: (value) => _saveQuietHours(enabled: value),
                ),
                if (quietEnabled) ...[
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Starts'),
                    trailing: TextButton(
                      onPressed: _pickStart,
                      child: Text(formatMinutes(_startMinutes)),
                    ),
                  ),
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Ends'),
                    trailing: TextButton(
                      onPressed: _pickEnd,
                      child: Text(formatMinutes(_endMinutes)),
                    ),
                  ),
                ],
                const SizedBox(height: 8),
                Text(
                  'Recent deliveries',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                if (_deliveries.isEmpty)
                  const Padding(
                    padding: EdgeInsets.only(top: 12),
                    child: Text('No deliveries yet.'),
                  )
                else
                  ..._deliveries.map(
                    (item) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(item['title'] as String? ?? 'Push'),
                      subtitle: Text(
                        '${item['type'] ?? 'type'} · '
                        '${item['status'] ?? (item['quietHoursDeferred'] == true ? 'deferred' : 'queued')} · '
                        '${item['provider'] ?? _providerName} · '
                        '${item['body'] ?? ''}'
                        '${item['error'] != null ? ' · ${item['error']}' : ''}',
                      ),
                    ),
                  ),
              ],
            ),
    );
  }
}
