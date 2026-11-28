import 'package:flutter/material.dart';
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
  };
  bool _saving = false;

  @override
  void dispose() {
    _alias.dispose();
    _observations.dispose();
    super.dispose();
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
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Validation notes')),
        body: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              'Facilitator tooling for the prototype validation plan. Use fictional aliases only.',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 16),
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
                value: _outcomes[task],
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
