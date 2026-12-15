import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/providers.dart';

class InvitationScreen extends ConsumerStatefulWidget {
  const InvitationScreen({super.key});

  @override
  ConsumerState<InvitationScreen> createState() => _InvitationScreenState();
}

class _InvitationScreenState extends ConsumerState<InvitationScreen> {
  bool _loading = true;
  Map<String, dynamic>? _invite;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final invite =
        await ref.read(appControllerProvider.notifier).loadWorkplaceInvitation();
    if (!mounted) return;
    setState(() {
      _invite = invite;
      _loading = false;
    });
  }

  Future<void> _rotate() async {
    final invite = await ref
        .read(appControllerProvider.notifier)
        .rotateWorkplaceInvitation();
    if (!mounted) return;
    if (invite == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Invitation code could not be rotated.')),
      );
      return;
    }
    setState(() => _invite = {
          ...?_invite,
          ...invite,
        });
  }

  Future<void> _updateCompletedWindow(int hours) async {
    final updated = await ref
        .read(appControllerProvider.notifier)
        .updateCompletedNextJourneyWindow(hours);
    if (!mounted) return;
    if (updated == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Completed journey window could not be updated.'),
        ),
      );
      return;
    }
    setState(() => _invite = {
          ...?_invite,
          ...updated,
        });
  }

  Future<void> _updateArchiveWindow(int hours) async {
    final updated = await ref
        .read(appControllerProvider.notifier)
        .updateCompletedJourneyArchiveWindow(hours);
    if (!mounted) return;
    if (updated == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Archive window could not be updated.'),
        ),
      );
      return;
    }
    setState(() => _invite = {
          ...?_invite,
          ...updated,
        });
  }

  @override
  Widget build(BuildContext context) {
    final code = _invite?['invitationCode'] as String?;
    final canRotate = _invite?['canRotate'] == true;
    final verified = _invite?['workplaceVerified'] == true;
    final canUpdateWindow = _invite?['canUpdateCompletedWindow'] == true;
    final canUpdateArchiveWindow = _invite?['canUpdateArchiveWindow'] == true;
    final windowHours =
        (_invite?['completedNextJourneyWindowHours'] as num?)?.toInt() ?? 4;
    final archiveHours =
        (_invite?['completedJourneyArchiveWindowHours'] as num?)?.toInt() ?? 4;
    final presets = (_invite?['completedNextJourneyWindowHourPresets']
                as List<dynamic>? ??
            const [2, 4, 6, 8, 12])
        .map((item) => (item as num).toInt())
        .toList();
    final archivePresets = (_invite?['completedJourneyArchiveWindowHourPresets']
                as List<dynamic>? ??
            const [2, 4, 6, 8, 12])
        .map((item) => (item as num).toInt())
        .toList();
    return Scaffold(
      appBar: AppBar(title: const Text('Workplace invitation')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Text(
                  'Share this code with colleagues so they can join ${_invite?['workplaceName'] ?? 'your workplace'} without searching the directory.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 16),
                if (!verified) ...[
                  Text(
                    'Verify your workplace email to view or rotate the invitation code.',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                  const SizedBox(height: 16),
                ],
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Invitation code'),
                  subtitle: Text(
                    !verified
                        ? 'Hidden until workplace verification is current'
                        : (code ?? 'No invitation code set'),
                  ),
                  trailing: code == null
                      ? null
                      : IconButton(
                          tooltip: 'Copy code',
                          onPressed: () async {
                            await Clipboard.setData(ClipboardData(text: code));
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Invitation code copied.')),
                            );
                          },
                          icon: const Icon(Icons.copy_outlined),
                        ),
                ),
                const SizedBox(height: 12),
                if (canRotate)
                  OutlinedButton(
                    onPressed: _rotate,
                    child: const Text('Rotate invitation code'),
                  )
                else if (verified)
                  Text(
                    'Only Circle organisers can rotate this code. You can still copy and share it.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                const SizedBox(height: 24),
                Text(
                  'Next-journey board window',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                const SizedBox(height: 4),
                Text(
                  'How long a completed commute stays on the next-journey board for clear-complete.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final hours in presets)
                      ChoiceChip(
                        label: Text('$hours hours'),
                        selected: hours == windowHours,
                        onSelected: !canUpdateWindow
                            ? null
                            : (selected) {
                                if (!selected || hours == windowHours) return;
                                _updateCompletedWindow(hours);
                              },
                      ),
                  ],
                ),
                if (!canUpdateWindow && verified) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Only Circle organisers can change this window. Current setting: $windowHours hours.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
                const SizedBox(height: 24),
                Text(
                  'Archive window',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                const SizedBox(height: 4),
                Text(
                  'How long after complete before the journey becomes archive-eligible.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final hours in archivePresets)
                      ChoiceChip(
                        label: Text('$hours hours'),
                        selected: hours == archiveHours,
                        onSelected: !canUpdateArchiveWindow
                            ? null
                            : (selected) {
                                if (!selected || hours == archiveHours) return;
                                _updateArchiveWindow(hours);
                              },
                      ),
                  ],
                ),
                if (!canUpdateArchiveWindow && verified) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Only Circle organisers can change this window. Current setting: $archiveHours hours.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ],
            ),
    );
  }
}
