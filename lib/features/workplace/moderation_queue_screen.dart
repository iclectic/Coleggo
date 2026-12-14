import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class ModerationQueueScreen extends ConsumerStatefulWidget {
  const ModerationQueueScreen({super.key});

  @override
  ConsumerState<ModerationQueueScreen> createState() =>
      _ModerationQueueScreenState();
}

class _ModerationQueueScreenState extends ConsumerState<ModerationQueueScreen> {
  bool _loading = true;
  bool _busy = false;
  Map<String, dynamic>? _payload;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  Future<void> _refresh() async {
    final payload = await ref
        .read(appControllerProvider.notifier)
        .loadModerationReports();
    if (!mounted) return;
    setState(() {
      _payload = payload;
      _loading = false;
    });
  }

  Future<void> _review(String reportId, String status) async {
    setState(() => _busy = true);
    final error = await ref.read(appControllerProvider.notifier).reviewModerationReport(
          reportId: reportId,
          status: status,
        );
    if (!mounted) return;
    setState(() => _busy = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          error ??
              (status == 'escalated'
                  ? 'Report escalated and message removed from the thread.'
                  : 'Report marked as $status.'),
        ),
      ),
    );
    await _refresh();
  }

  @override
  Widget build(BuildContext context) {
    final reports = (_payload?['reports'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Moderation queue'),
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
                          'Prototype moderation queue for Circle messages.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${_payload?['count'] ?? reports.length} open report${reports.length == 1 ? '' : 's'}',
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 16),
                    if (reports.isEmpty)
                      const Text('No submitted reports for your worksite.')
                    else
                      ...reports.map(
                        (report) => Padding(
                          padding: const EdgeInsets.only(bottom: 20),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                report['circleName'] as String? ?? 'Circle',
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '"${report['messagePreview'] ?? ''}"',
                                style: Theme.of(context).textTheme.bodyMedium,
                              ),
                              const SizedBox(height: 4),
                              Text(
                                'Reason: ${report['reason'] ?? 'not provided'} · '
                                'State: ${report['deliveryState'] ?? 'unknown'}',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                              const SizedBox(height: 8),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  OutlinedButton(
                                    onPressed: _busy
                                        ? null
                                        : () => _review(
                                              report['id'] as String,
                                              'reviewed',
                                            ),
                                    child: const Text('Reviewed'),
                                  ),
                                  OutlinedButton(
                                    onPressed: _busy
                                        ? null
                                        : () => _review(
                                              report['id'] as String,
                                              'dismissed',
                                            ),
                                    child: const Text('Dismiss'),
                                  ),
                                  FilledButton.tonal(
                                    onPressed: _busy
                                        ? null
                                        : () => _review(
                                              report['id'] as String,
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
