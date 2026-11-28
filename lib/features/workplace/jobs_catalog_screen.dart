import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class JobsCatalogScreen extends ConsumerStatefulWidget {
  const JobsCatalogScreen({super.key});

  @override
  ConsumerState<JobsCatalogScreen> createState() => _JobsCatalogScreenState();
}

class _JobsCatalogScreenState extends ConsumerState<JobsCatalogScreen> {
  bool _loading = true;
  bool _busy = false;
  Map<String, dynamic>? _catalog;
  final Map<String, Map<String, dynamic>> _results = {};

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final catalog =
        await ref.read(appControllerProvider.notifier).loadJobsCatalog();
    if (!mounted) return;
    setState(() {
      _catalog = catalog;
      _loading = false;
    });
  }

  Future<void> _run(Map<String, dynamic> job) async {
    final path = job['path'] as String?;
    final id = job['id'] as String? ?? path ?? 'job';
    if (path == null) return;
    setState(() => _busy = true);
    final result =
        await ref.read(appControllerProvider.notifier).runFacilitatorJob(path);
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (result != null) _results[id] = result;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          result == null
              ? 'Job could not be run. Manual jobs may be disabled.'
              : '${job['title'] ?? 'Job'} finished.',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final jobs = (_catalog?['jobs'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    final allowed = _catalog?['allowed'] == true;
    return Scaffold(
      appBar: AppBar(title: const Text('Facilitator jobs')),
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
                      _catalog?['note'] as String? ??
                          'Manual staging jobs for journey generation, confirmation windows and request expiry.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      allowed
                          ? 'Manual jobs are enabled in this environment.'
                          : 'Manual jobs are disabled here.',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                            color: allowed
                                ? Theme.of(context).colorScheme.primary
                                : Theme.of(context).colorScheme.error,
                          ),
                    ),
                    const SizedBox(height: 20),
                    if (jobs.isEmpty)
                      const Text('No job catalog was returned.')
                    else
                      ...jobs.map((job) {
                        final id = job['id'] as String? ?? '';
                        final result = _results[id];
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                job['title'] as String? ?? id,
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 4),
                              Text(job['description'] as String? ?? ''),
                              const SizedBox(height: 8),
                              OutlinedButton.icon(
                                onPressed: !allowed || _busy
                                    ? null
                                    : () => _run(job),
                                icon: const Icon(Icons.play_arrow_rounded),
                                label: const Text('Run now'),
                              ),
                              if (result != null) ...[
                                const SizedBox(height: 8),
                                Text(
                                  result.entries
                                      .map((entry) => '${entry.key}: ${entry.value}')
                                      .join(' · '),
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                              ],
                            ],
                          ),
                        );
                      }),
                  ],
                ),
              ),
            ),
    );
  }
}
