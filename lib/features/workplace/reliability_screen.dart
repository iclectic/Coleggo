import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../../data/models/reliability_profile.dart';
import '../state/providers.dart';

class ReliabilityScreen extends ConsumerStatefulWidget {
  const ReliabilityScreen({super.key});

  @override
  ConsumerState<ReliabilityScreen> createState() => _ReliabilityScreenState();
}

class _ReliabilityScreenState extends ConsumerState<ReliabilityScreen> {
  bool _loading = true;
  CommuteReliabilityProfile? _profile;
  String? _error;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final ok = await ref.read(appControllerProvider.notifier).loadReliability();
    if (!mounted) return;
    final cached =
        ref.read(appControllerProvider).reliabilityProfiles.firstOrNull;
    setState(() {
      _loading = false;
      if (!ok || cached == null) {
        _error = ref.read(appControllerProvider).errorMessage ??
            'Reliability signals could not be loaded.';
        _profile = null;
      } else {
        _error = null;
        _profile = cached;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final profile = _profile;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Reliability signals'),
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
                  maxWidth: AppConstants.maxFormWidth,
                ),
                child: ListView(
                  padding: const EdgeInsets.all(24),
                  children: [
                    Text(
                      'These are behavioural journey signals only. They do not measure character, driving ability, insurance or criminal history.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 16),
                    if (_error != null)
                      Text(
                        _error!,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      )
                    else if (profile == null)
                      const Text('No reliability profile is available yet.')
                    else ...[
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(
                          profile.workplaceVerified
                              ? Icons.verified_outlined
                              : Icons.mark_email_unread_outlined,
                        ),
                        title: Text(
                          profile.workplaceVerified
                              ? 'Workplace domain verified'
                              : 'Workplace verification not current',
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Positive signals',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      if (profile.positives.isEmpty)
                        const Text('No positive signals yet.')
                      else
                        ...profile.positives.map(
                          (signal) => ListTile(
                            contentPadding: EdgeInsets.zero,
                            leading: const Icon(Icons.check_circle_outline),
                            title: Text(signal.label),
                            trailing: Text('${signal.count}'),
                          ),
                        ),
                      const SizedBox(height: 16),
                      Text(
                        'Signals to watch',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      if (profile.warnings.isEmpty)
                        const Text('No warning signals right now.')
                      else
                        ...profile.warnings.map(
                          (signal) => ListTile(
                            contentPadding: EdgeInsets.zero,
                            leading: Icon(
                              Icons.warning_amber_outlined,
                              color: Theme.of(context).colorScheme.error,
                            ),
                            title: Text(signal.label),
                            trailing: Text('${signal.count}'),
                          ),
                        ),
                    ],
                  ],
                ),
              ),
            ),
    );
  }
}
