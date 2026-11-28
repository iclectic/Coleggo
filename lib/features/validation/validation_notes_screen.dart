import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/providers.dart';

class ValidationNotesScreen extends ConsumerStatefulWidget {
  const ValidationNotesScreen({super.key});

  @override
  ConsumerState<ValidationNotesScreen> createState() =>
      _ValidationNotesScreenState();
}

class _ValidationNotesScreenState extends ConsumerState<ValidationNotesScreen> {
  final _alias = TextEditingController(text: 'P-001');
  final _observations = TextEditingController();
  final _outcomes = <String, String>{
    'privacy': 'completed',
    'setup': 'completed',
    'match': 'completed',
    'join': 'completed',
    'journey': 'completed',
    'dataControl': 'completed',
    'safetyLimits': 'completed',
  };
  bool _saving = false;
  bool _loadingPack = true;
  Map<String, dynamic>? _summary;
  List<Map<String, dynamic>> _sessions = const [];

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_loadPack);
  }

  @override
  void dispose() {
    _alias.dispose();
    _observations.dispose();
    super.dispose();
  }

  Future<void> _loadPack() async {
    final notifier = ref.read(appControllerProvider.notifier);
    final summary = await notifier.loadValidationSummary();
    final sessions = await notifier.loadValidationSessions();
    if (!mounted) return;
    setState(() {
      _summary = summary;
      _sessions = sessions;
      _loadingPack = false;
    });
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    final ok = await ref.read(appControllerProvider.notifier).saveValidationSession(
          participantAlias: _alias.text.trim(),
          taskOutcomes: Map<String, String>.from(_outcomes),
          device: Theme.of(context).platform.name,
          observations: _observations.text.trim().isEmpty
              ? null
              : _observations.text.trim(),
          severity: 'low',
        );
    if (!mounted) return;
    setState(() => _saving = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? 'Validation notes saved for ${_alias.text.trim()}.'
              : 'Validation notes could not be saved.',
        ),
      ),
    );
    if (ok) await _loadPack();
  }

  Future<void> _export() async {
    final markdown =
        await ref.read(appControllerProvider.notifier).exportValidationMarkdown();
    if (!mounted) return;
    if (markdown == null || markdown.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Validation export could not be loaded.')),
      );
      return;
    }
    await Clipboard.setData(ClipboardData(text: markdown));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Validation export copied to the clipboard.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final rates = _summary?['rates'] as Map<String, dynamic>?;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Validation notes'),
        actions: [
          IconButton(
            tooltip: 'Copy markdown export',
            onPressed: _export,
            icon: const Icon(Icons.ios_share_outlined),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Facilitator tooling for the prototype validation plan. Use fictional aliases only.',
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 16),
          if (_loadingPack)
            const LinearProgressIndicator()
          else ...[
            Text(
              'Session pack',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Text(
              'Sessions: ${_summary?['sessionCount'] ?? 0} · '
              'Critical/high: ${_summary?['criticalOrHighCount'] ?? 0} · '
              'Core independent: ${_pct(rates?['coreIndependentRate'])}',
            ),
            const SizedBox(height: 12),
            if (_sessions.isEmpty)
              const Text('No sessions recorded yet.')
            else
              ..._sessions.take(8).map(
                    (session) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(session['participantAlias'] as String? ?? 'Alias'),
                      subtitle: Text(
                        '${session['device'] ?? 'Device unknown'} · '
                        '${session['severity'] ?? 'severity n/a'}',
                      ),
                    ),
                  ),
            const Divider(height: 32),
          ],
          TextField(
            controller: _alias,
            decoration: const InputDecoration(
              labelText: 'Participant alias',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _observations,
            maxLines: 4,
            decoration: const InputDecoration(
              labelText: 'Observations',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Task outcomes',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          ..._outcomes.keys.map(
            (task) => DropdownButtonFormField<String>(
              initialValue: _outcomes[task],
              decoration: InputDecoration(labelText: task),
              items: const [
                DropdownMenuItem(value: 'completed', child: Text('Completed')),
                DropdownMenuItem(
                  value: 'completed_with_help',
                  child: Text('Completed with help'),
                ),
                DropdownMenuItem(
                  value: 'not_completed',
                  child: Text('Not completed'),
                ),
              ],
              onChanged: (value) {
                if (value == null) return;
                setState(() => _outcomes[task] = value);
              },
            ),
          ),
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _saving ? null : _save,
            child: Text(_saving ? 'Saving…' : 'Save session notes'),
          ),
        ],
      ),
    );
  }

  String _pct(Object? value) {
    if (value == null) return 'n/a';
    if (value is! num) return value.toString();
    return '${(value * 100).toStringAsFixed(0)}%';
  }
}
