import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class AttendanceSummaryScreen extends ConsumerStatefulWidget {
  const AttendanceSummaryScreen({required this.circleId, super.key});

  final String circleId;

  @override
  ConsumerState<AttendanceSummaryScreen> createState() =>
      _AttendanceSummaryScreenState();
}

class _AttendanceSummaryScreenState
    extends ConsumerState<AttendanceSummaryScreen> {
  bool _loading = true;
  Map<String, dynamic>? _payload;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final payload = await ref
        .read(appControllerProvider.notifier)
        .loadAttendanceSummary(widget.circleId);
    if (!mounted) return;
    setState(() {
      _payload = payload;
      _loading = false;
    });
  }

  String _formatDate(Object? value) {
    if (value == null) return 'Unknown';
    final parsed = DateTime.tryParse(value.toString())?.toLocal();
    if (parsed == null) return value.toString();
    return '${parsed.day.toString().padLeft(2, '0')}/'
        '${parsed.month.toString().padLeft(2, '0')}/'
        '${parsed.year} ${parsed.hour.toString().padLeft(2, '0')}:'
        '${parsed.minute.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    final summaries = (_payload?['summaries'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    final circle = ref
        .watch(appControllerProvider)
        .circles
        .where((item) => item.id == widget.circleId)
        .firstOrNull;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Attendance summary'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: () async {
              setState(() => _loading = true);
              await _load();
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
                  maxWidth: AppConstants.maxContentWidth,
                ),
                child: ListView(
                  padding: const EdgeInsets.all(24),
                  children: [
                    Text(
                      circle?.name ?? 'Commute Circle',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _payload?['note'] as String? ??
                          'Recent journey confirmation snapshot for this Circle.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 16),
                    if (_payload == null)
                      const Text(
                        'Attendance summaries are available in backend mode.',
                      )
                    else if (summaries.isEmpty)
                      const Text('No journeys have been generated for this Circle yet.')
                    else
                      ...summaries.map(
                        (summary) => ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: Text(_formatDate(summary['scheduledFor'])),
                          subtitle: Text(
                            '${summary['state'] ?? 'state'} · '
                            'Confirmed ${summary['confirmed'] ?? 0} · '
                            'Not travelling ${summary['notTravelling'] ?? 0} · '
                            'Undecided ${summary['undecided'] ?? 0} · '
                            'Members ${summary['totalMembers'] ?? 0}',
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
