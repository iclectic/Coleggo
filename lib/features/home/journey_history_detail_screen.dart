import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/share_trip_summary.dart';
import '../../data/models/journey.dart';
import '../state/providers.dart';

class JourneyHistoryDetailScreen extends ConsumerStatefulWidget {
  const JourneyHistoryDetailScreen({required this.journeyId, super.key});

  final String journeyId;

  @override
  ConsumerState<JourneyHistoryDetailScreen> createState() =>
      _JourneyHistoryDetailScreenState();
}

class _JourneyHistoryDetailScreenState
    extends ConsumerState<JourneyHistoryDetailScreen> {
  bool _loading = true;
  String? _error;
  JourneyOccurrence? _journey;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_load);
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final result = await ref
        .read(appControllerProvider.notifier)
        .loadJourneyDetail(widget.journeyId);
    if (!mounted) return;
    setState(() {
      _journey = result;
      _error = result == null ? 'Could not load this journey history.' : null;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final journey = _journey;
    final card = journey?.tripCard;
    final scheduled = journey == null
        ? null
        : DateFormat('EEE d MMM yyyy').format(journey.date.toLocal());
    return Scaffold(
      appBar: AppBar(
        title: const Text('Journey history'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: _loading ? null : _load,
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
                    if (_error != null) ...[
                      Text(
                        _error!,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ] else if (journey != null) ...[
                      Text(
                        card?.workplaceName?.trim().isNotEmpty == true
                            ? card!.workplaceName!
                            : 'Workplace commute',
                        style: Theme.of(context).textTheme.headlineSmall
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        [
                          journey.status == JourneyStatus.archived
                              ? 'Archived'
                              : journey.status == JourneyStatus.completed
                                  ? 'Completed'
                                  : journey.status.name,
                          ?scheduled,
                          ?card?.worksiteName?.trim().isNotEmpty == true
                              ? card!.worksiteName!.trim()
                              : null,
                        ].join(' · '),
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                      if ((card?.meetingPointLabel ?? '')
                          .trim()
                          .isNotEmpty) ...[
                        const SizedBox(height: 12),
                        Text(
                          'Agreed pickup: ${card!.meetingPointLabel!.trim()}',
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                      ],
                      if ((card?.progressLabel ?? '').trim().isNotEmpty) ...[
                        const SizedBox(height: 8),
                        Text(
                          card!.progressLabel!,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                      const SizedBox(height: 12),
                      Text(
                        'This is a saved Circle journey summary. Times remain the Circle plan, not live traffic ETA or live GPS.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      if ((card?.summaryCopy ?? '').trim().isNotEmpty) ...[
                        const SizedBox(height: 16),
                        FilledButton(
                          onPressed: () => shareTripSummary(
                            context,
                            summaryCopy: card!.summaryCopy!,
                            completed: true,
                          ),
                          child: const Text('Share trip summary'),
                        ),
                        const SizedBox(height: 8),
                        OutlinedButton(
                          onPressed: () async {
                            await Clipboard.setData(
                              ClipboardData(text: card!.summaryCopy!),
                            );
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text(
                                  'Trip summary copied. Times remain the Circle plan, not live traffic ETA.',
                                ),
                              ),
                            );
                          },
                          child: const Text('Copy trip summary'),
                        ),
                        const SizedBox(height: 16),
                        SelectableText(
                          card!.summaryCopy!,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ],
                  ],
                ),
              ),
            ),
    );
  }
}
