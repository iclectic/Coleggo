import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../../data/services/client_telemetry_service.dart';
import '../state/providers.dart';

class TelemetryDiagnosticsScreen extends ConsumerStatefulWidget {
  const TelemetryDiagnosticsScreen({super.key});

  @override
  ConsumerState<TelemetryDiagnosticsScreen> createState() =>
      _TelemetryDiagnosticsScreenState();
}

class _TelemetryDiagnosticsScreenState
    extends ConsumerState<TelemetryDiagnosticsScreen> {
  bool _loading = true;
  bool _busy = false;
  List<Map<String, dynamic>> _events = const [];
  Map<String, dynamic>? _traces;
  Map<String, dynamic>? _attestation;
  MockAttestationMode _mode = MockAttestationMode.verified;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  Future<void> _refresh() async {
    final notifier = ref.read(appControllerProvider.notifier);
    final events = await notifier.loadTelemetryEvents();
    final traces = await notifier.loadTelemetryTraces();
    final attestation = await notifier.loadAttestationPolicy();
    final mode = notifier.currentMockAttestationMode();
    if (!mounted) return;
    setState(() {
      _events = events;
      _traces = traces;
      _attestation = attestation;
      _mode = mode;
      _loading = false;
    });
  }

  Future<void> _setMode(MockAttestationMode mode) async {
    await ref.read(appControllerProvider.notifier).setMockAttestationMode(mode);
    if (!mounted) return;
    setState(() => _mode = mode);
  }

  Future<void> _sendDiagnostic() async {
    setState(() => _busy = true);
    final ok = await ref
        .read(appControllerProvider.notifier)
        .sendDiagnosticReport(note: 'Facilitator diagnostic from telemetry screen');
    if (!mounted) return;
    setState(() => _busy = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? 'Diagnostic report uploaded.'
              : 'Diagnostic report was rejected (check mock attestation).',
        ),
      ),
    );
    await _refresh();
  }

  String _formatDate(Object? value) {
    if (value == null) return '';
    final parsed = DateTime.tryParse(value.toString())?.toLocal();
    if (parsed == null) return value.toString();
    return '${parsed.day.toString().padLeft(2, '0')}/'
        '${parsed.month.toString().padLeft(2, '0')}/'
        '${parsed.year} ${parsed.hour.toString().padLeft(2, '0')}:'
        '${parsed.minute.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    final spans = (_traces?['spans'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Telemetry diagnostics'),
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
                      _traces?['note'] as String? ??
                          'Privacy-safe crash and diagnostic intake with a mock OpenTelemetry buffer for staging.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Mock device attestation',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _attestation?['note'] as String? ??
                          'Pilot builds use mock tokens only. Real Play Integrity stays deferred.',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final mode in MockAttestationMode.values)
                          ChoiceChip(
                            label: Text(mode.label),
                            selected: _mode == mode,
                            onSelected: (_) => _setMode(mode),
                          ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    FilledButton.icon(
                      onPressed: _busy ? null : _sendDiagnostic,
                      icon: const Icon(Icons.bug_report_outlined),
                      label: const Text('Send diagnostic report'),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      'My recent events',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 8),
                    if (_events.isEmpty)
                      const Text('No telemetry events yet.')
                    else
                      ..._events.map(
                        (event) => ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: Text(
                            '${event['kind'] ?? 'event'} · ${_formatDate(event['createdAt'])}',
                          ),
                          subtitle: Text(
                            '${event['message'] ?? ''}'
                            '${event['attestationState'] != null ? ' · attestation ${event['attestationState']}' : ''}',
                          ),
                        ),
                      ),
                    const SizedBox(height: 24),
                    Text(
                      'Mock OTEL spans (${_traces?['exporter'] ?? 'mock'})',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 8),
                    if (spans.isEmpty)
                      const Text('No mock spans buffered yet.')
                    else
                      ...spans.take(20).map(
                            (span) => ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text(span['name'] as String? ?? 'span'),
                              subtitle: Text(
                                '${span['status'] ?? 'ok'} · '
                                '${span['durationMs'] ?? 0} ms',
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
