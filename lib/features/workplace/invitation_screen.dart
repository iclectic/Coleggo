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
    setState(() => _invite = invite);
  }

  @override
  Widget build(BuildContext context) {
    final code = _invite?['invitationCode'] as String?;
    final canRotate = _invite?['canRotate'] == true;
    final verified = _invite?['workplaceVerified'] == true;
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
              ],
            ),
    );
  }
}
