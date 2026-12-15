import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../../data/services/offline_outbox_service.dart';
import '../state/providers.dart';

class OfflineOutboxScreen extends ConsumerStatefulWidget {
  const OfflineOutboxScreen({super.key});

  @override
  ConsumerState<OfflineOutboxScreen> createState() =>
      _OfflineOutboxScreenState();
}

class _OfflineOutboxScreenState extends ConsumerState<OfflineOutboxScreen> {
  bool _busy = false;
  List<OutboxEntry> _entries = const [];

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_refresh);
  }

  void _refresh() {
    setState(() {
      _entries =
          ref.read(appControllerProvider.notifier).pendingOfflineEntries();
    });
  }

  Future<void> _flush() async {
    setState(() => _busy = true);
    final flushed =
        await ref.read(appControllerProvider.notifier).flushOfflineOutbox();
    if (!mounted) return;
    setState(() => _busy = false);
    _refresh();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          flushed == 0
              ? 'No offline writes were flushed.'
              : 'Flushed $flushed offline write(s).',
        ),
      ),
    );
  }

  Future<void> _discard(OutboxEntry entry) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Discard queued write?'),
        content: Text(
          'Remove ${_label(entry.type)} from the outbox without sending it to the server.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Discard'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    await ref
        .read(appControllerProvider.notifier)
        .discardOfflineEntry(entry.id);
    if (!mounted) return;
    _refresh();
  }

  Future<void> _clearAll() async {
    if (_entries.isEmpty) return;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Clear offline outbox?'),
        content: Text(
          'Discard all ${_entries.length} pending write(s) without flushing them.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Clear all'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    await ref.read(appControllerProvider.notifier).clearOfflineOutbox();
    if (!mounted) return;
    _refresh();
  }

  String _label(OutboxOperationType type) => switch (type) {
        OutboxOperationType.confirmAttendance => 'Confirm attendance',
        OutboxOperationType.cancelJourney => 'Cancel journey',
        OutboxOperationType.selectBackup => 'Select journey backup',
        OutboxOperationType.nominateBackupDriver => 'Nominate Circle backup',
        OutboxOperationType.sendMessage => 'Send message',
        OutboxOperationType.joinCircle => 'Join Circle',
        OutboxOperationType.pauseCircle => 'Pause Circle',
        OutboxOperationType.resumeCircle => 'Resume Circle',
        OutboxOperationType.pauseParticipation => 'Pause participation',
        OutboxOperationType.leaveCircle => 'Leave Circle',
        OutboxOperationType.updateCircleDetails => 'Update Circle details',
        OutboxOperationType.applyCostShare => 'Apply cost-share',
      };

  String _age(DateTime createdAt) {
    final delta = DateTime.now().difference(createdAt);
    if (delta.inMinutes < 1) return 'just now';
    if (delta.inHours < 1) return '${delta.inMinutes} min ago';
    if (delta.inDays < 1) return '${delta.inHours} h ago';
    return '${delta.inDays} d ago';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Offline outbox'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: _refresh,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            maxWidth: AppConstants.maxFormWidth,
          ),
          child: ListView(
            padding: const EdgeInsets.all(24),
            children: [
              Text(
                'Queued writes wait here until connectivity returns. Server state wins on conflict; 404/409 entries are discarded on flush. Rate-limited writes stay queued and flush again after the server Retry-After wait.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 16),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton.icon(
                    onPressed: _busy || _entries.isEmpty ? null : _flush,
                    icon: const Icon(Icons.cloud_upload_outlined),
                    label: const Text('Flush now'),
                  ),
                  OutlinedButton.icon(
                    onPressed: _busy || _entries.isEmpty ? null : _clearAll,
                    icon: const Icon(Icons.delete_outline),
                    label: const Text('Clear all'),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              Text(
                'Pending (${_entries.length})',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              if (_entries.isEmpty)
                const Text('No offline writes queued.')
              else
                ..._entries.map(
                  (entry) => ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(_label(entry.type)),
                    subtitle: Text(
                      '${_age(entry.createdAt)} · ${entry.idempotencyKey}',
                    ),
                    trailing: IconButton(
                      tooltip: 'Discard',
                      onPressed: _busy ? null : () => _discard(entry),
                      icon: const Icon(Icons.close_rounded),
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
