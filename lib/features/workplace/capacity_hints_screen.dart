import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../state/providers.dart';

class CapacityHintsScreen extends ConsumerStatefulWidget {
  const CapacityHintsScreen({super.key});

  @override
  ConsumerState<CapacityHintsScreen> createState() =>
      _CapacityHintsScreenState();
}

class _CapacityHintsScreenState extends ConsumerState<CapacityHintsScreen> {
  bool _loading = true;
  Map<String, dynamic>? _payload;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    final data =
        await ref.read(appControllerProvider.notifier).loadCapacityHints();
    if (!mounted) return;
    setState(() {
      _payload = data;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final hints = (_payload?['capacityHints'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Capacity hints'),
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
                      _payload?['note'] as String? ??
                          'Employer-safe corridor gaps for organisers. Individual home locations are never shown.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${_payload?['hintCount'] ?? hints.length} under-served corridor${hints.length == 1 ? '' : 's'}',
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 16),
                    if (hints.isEmpty)
                      const Text(
                        'No capacity gaps right now. When weekday demand exceeds Circle seats on a corridor, hints appear here so organisers can invite drivers or adjust seats.',
                      )
                    else
                      ...hints.map(
                        (hint) => Padding(
                          padding: const EdgeInsets.only(bottom: 16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                hint['corridor'] as String? ?? 'Corridor',
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 4),
                              Text(hint['message'] as String? ?? ''),
                              const SizedBox(height: 4),
                              Text(
                                'Demand ${hint['demand'] ?? 0} · '
                                'Seats ${hint['seatSupply'] ?? 0} · '
                                'Gap ${hint['gap'] ?? ((hint['demand'] as num?) ?? 0) - ((hint['seatSupply'] as num?) ?? 0)} · '
                                'Days ${(hint['underServedLabels'] as List<dynamic>? ?? const []).join(', ')}',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ],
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
