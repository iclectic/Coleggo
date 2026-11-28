import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class IncidentQueueScreen extends ConsumerStatefulWidget {
  const IncidentQueueScreen({super.key});

  @override
  ConsumerState<IncidentQueueScreen> createState() =>
      _IncidentQueueScreenState();
}

class _IncidentQueueScreenState extends ConsumerState<IncidentQueueScreen> {
  bool _loading = true;
  bool _busy = false;
  Map<String, dynamic>? _payload;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  Future<void> _refresh() async {
    final payload =
        await ref.read(appControllerProvider.notifier).loadIncidentReports();
    if (!mounted) return;
    setState(() {
      _payload = payload;
      _loading = false;
    });
  }

  Future<void> _update(String incidentId, String status) async {
    setState(() => _busy = true);
    final ok = await ref.read(appControllerProvider.notifier).updateIncidentReport(
          incidentId: incidentId,
          status: status,
        );
    if (!mounted) return;
    setState(() => _busy = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok ? 'Incident marked as $status.' : 'Incident could not be updated.',
        ),
      ),
    );
    await _refresh();
  }

  @override
  Widget build(BuildContext context) {
    final incidents = (_payload?['incidents'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Incident queue'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: () async {
              setState(() => _loading = true);
              await _refresh();
            },
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  maxWidth: AppConstants.maxFormWidth,
                ),
                child: ListView(
                  padding: const EdgeInsets.all(24),
                  children: [
                    Text(
                      _payload?['note'] as String? ??
                          'Workplace commuting safety follow-up only.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${_payload?['count'] ?? incidents.length} open incident${incidents.length == 1 ? '' : 's'}',
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 16),
                    if (incidents.isEmpty)
                      const Text('No submitted incidents for your worksite.')
                    else
                      ...incidents.map(
                        (incident) => Padding(
                          padding: const EdgeInsets.only(bottom: 20),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${incident['circleName'] ?? 'Circle'} · ${incident['category'] ?? 'other'}',
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 4),
                              Text(incident['summary'] as String? ?? ''),
                              const SizedBox(height: 8),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  OutlinedButton(
                                    onPressed: _busy
                                        ? null
                                        : () => _update(
                                              incident['id'] as String,
                                              'acknowledged',
                                            ),
                                    child: const Text('Acknowledge'),
                                  ),
                                  OutlinedButton(
                                    onPressed: _busy
                                        ? null
                                        : () => _update(
                                              incident['id'] as String,
                                              'resolved',
                                            ),
                                    child: const Text('Resolve'),
                                  ),
                                  FilledButton.tonal(
                                    onPressed: _busy
                                        ? null
                                        : () => _update(
                                              incident['id'] as String,
                                              'escalated',
                                            ),
                                    child: const Text('Escalate'),
                                  ),
                                ],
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
