import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/providers.dart';

class SloScreen extends ConsumerStatefulWidget {
  const SloScreen({super.key});

  @override
  ConsumerState<SloScreen> createState() => _SloScreenState();
}

class _SloScreenState extends ConsumerState<SloScreen> {
  bool _loading = true;
  Map<String, dynamic>? _slo;
  Map<String, dynamic>? _rateLimits;
  List<Map<String, dynamic>> _audit = const [];

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final notifier = ref.read(appControllerProvider.notifier);
    final slo = await notifier.loadSloSnapshot();
    final rateLimits = await notifier.loadRateLimitSnapshot();
    final audit = await notifier.loadAuditEvents();
    if (!mounted) return;
    setState(() {
      _slo = slo;
      _rateLimits = rateLimits;
      _audit = audit;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final targets = _slo?['targets'] as Map<String, dynamic>?;
    final limits = (_rateLimits?['limits'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    final ipLimits = (_rateLimits?['ipLimits'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('API reliability'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: () async {
              setState(() => _loading = true);
              await _load();
            },
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _slo == null
              ? const Center(
                  child: Text('SLO data is available in backend mode.'),
                )
              : ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    Text(
                      'Rolling API snapshot for pilot on-call. Individual home locations are never shown.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 16),
                    _tile('Requests in window', '${_slo?['requestCount'] ?? 0}'),
                    _tile(
                      'Error rate',
                      _pct(_slo?['errorRate']),
                    ),
                    _tile(
                      'p95 latency',
                      '${(_slo?['p95LatencyMs'] as num?)?.toStringAsFixed(0) ?? '0'} ms',
                    ),
                    _tile(
                      'Error budget remaining',
                      _pct(_slo?['errorBudgetRemaining']),
                    ),
                    _tile(
                      'Burning error budget',
                      _slo?['burningErrorBudget'] == true ? 'Yes' : 'No',
                    ),
                    _tile(
                      'Latency budget OK',
                      _slo?['latencyBudgetOk'] == true ? 'Yes' : 'No',
                    ),
                    if (targets != null) ...[
                      const SizedBox(height: 8),
                      Text(
                        'Targets: max error ${_pct(targets['maxErrorRate'])}, '
                        'max p95 ${targets['maxP95LatencyMs']} ms',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                    const SizedBox(height: 20),
                    Text(
                      'Your rate limits',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _rateLimits?['note'] as String? ??
                          'In-process staging counters for this session.',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    if (limits.isEmpty)
                      const Padding(
                        padding: EdgeInsets.only(top: 8),
                        child: Text('No rate-limit policies available.'),
                      )
                    else
                      ...limits.map(_limitTile),
                    if (ipLimits.isNotEmpty) ...[
                      const SizedBox(height: 20),
                      Text(
                        'This network rate limits',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Per-IP staging counters for unauthenticated auth and public catalogue routes.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      ...ipLimits.map(_limitTile),
                    ],
                    const SizedBox(height: 20),
                    Text(
                      'Recent audit events',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    if (_audit.isEmpty)
                      const Padding(
                        padding: EdgeInsets.only(top: 8),
                        child: Text('No recent audit events.'),
                      )
                    else
                      ..._audit.take(12).map(
                            (event) => ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text(event['type'] as String? ?? 'event'),
                              subtitle: Text(
                                '${event['subjectType'] ?? ''} ${event['subjectId'] ?? ''}',
                              ),
                            ),
                          ),
                  ],
                ),
    );
  }

  Widget _tile(String label, String value) => ListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(label),
        trailing: Text(value, style: Theme.of(context).textTheme.titleMedium),
      );

  Widget _limitTile(Map<String, dynamic> item) => ListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(item['description'] as String? ?? 'limit'),
        subtitle: Text(
          '${item['used'] ?? 0} used · '
          '${item['remaining'] ?? 0} remaining of ${item['limit'] ?? 0}',
        ),
        trailing: Text(
          (item['resetsInSeconds'] as num?)?.toInt() == 0
              ? 'fresh'
              : '${item['resetsInSeconds']}s',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      );

  String _pct(Object? value) {
    if (value == null) return 'n/a';
    if (value is! num) return value.toString();
    return '${(value * 100).toStringAsFixed(0)}%';
  }
}
