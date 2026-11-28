import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/providers.dart';

class EfficiencyMetricsScreen extends ConsumerStatefulWidget {
  const EfficiencyMetricsScreen({super.key});

  @override
  ConsumerState<EfficiencyMetricsScreen> createState() =>
      _EfficiencyMetricsScreenState();
}

class _EfficiencyMetricsScreenState
    extends ConsumerState<EfficiencyMetricsScreen> {
  Map<String, dynamic>? _payload;
  bool _loading = true;
  bool _exporting = false;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final data =
        await ref.read(appControllerProvider.notifier).loadEfficiencyMetrics();
    if (!mounted) return;
    setState(() {
      _payload = data;
      _loading = false;
    });
  }

  Future<void> _copyExport() async {
    setState(() => _exporting = true);
    final markdown = await ref
        .read(appControllerProvider.notifier)
        .loadEfficiencyExport();
    if (!mounted) return;
    setState(() => _exporting = false);
    if (markdown == null || markdown.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Efficiency export is available in backend mode.',
          ),
        ),
      );
      return;
    }
    await Clipboard.setData(ClipboardData(text: markdown));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Copied employer-safe efficiency report to the clipboard.'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final metrics = _payload?['metrics'] as Map<String, dynamic>?;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Corridor efficiency'),
        actions: [
          if (metrics != null)
            IconButton(
              tooltip: 'Copy markdown export',
              onPressed: _exporting ? null : _copyExport,
              icon: _exporting
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.copy_all_outlined),
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : metrics == null
              ? const Center(
                  child: Text(
                    'Efficiency metrics are available in backend mode.',
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    Text(
                      'Employer-safe aggregates for your worksite. Individual home locations are never shown.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: _exporting ? null : _copyExport,
                      icon: const Icon(Icons.ios_share_outlined),
                      label: const Text('Copy efficiency report'),
                    ),
                    const SizedBox(height: 16),
                    _MetricTile(
                      label: 'Circle fill rate',
                      value: _pct(metrics['circleFillRate']),
                    ),
                    _MetricTile(
                      label: 'Confirmation rate',
                      value: _pct(metrics['confirmationRate']),
                    ),
                    _MetricTile(
                      label: 'Late cancellation rate',
                      value: _pct(metrics['lateCancellationRate']),
                    ),
                    _MetricTile(
                      label: 'Median time to confirm',
                      value: metrics['medianTimeToConfirmMinutes'] == null
                          ? 'Not enough data'
                          : '${(metrics['medianTimeToConfirmMinutes'] as num).toStringAsFixed(0)} minutes',
                    ),
                    _MetricTile(
                      label: 'Backup coverage',
                      value: _pct(metrics['backupCoverage']),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Capacity hints',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 8),
                    ...((metrics['capacityHints'] as List<dynamic>? ?? const [])
                        .cast<Map<String, dynamic>>()
                        .map(
                          (hint) => ListTile(
                            contentPadding: EdgeInsets.zero,
                            title:
                                Text(hint['corridor'] as String? ?? 'Corridor'),
                            subtitle: Text(
                              '${hint['message'] ?? ''}'
                              '${hint['gap'] != null ? ' · Gap ${hint['gap']}' : ''}',
                            ),
                          ),
                        )),
                  ],
                ),
    );
  }

  String _pct(Object? value) {
    if (value == null) return 'Not enough data';
    if (value is! num) return value.toString();
    return '${(value * 100).toStringAsFixed(0)}%';
  }
}

class _MetricTile extends StatelessWidget {
  const _MetricTile({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => ListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(label),
        trailing: Text(value, style: Theme.of(context).textTheme.titleMedium),
      );
}
