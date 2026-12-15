import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../core/constants/app_constants.dart';
import '../../data/models/recent_journey.dart';
import '../state/providers.dart';

class JourneyHistoryListScreen extends ConsumerStatefulWidget {
  const JourneyHistoryListScreen({super.key});

  @override
  ConsumerState<JourneyHistoryListScreen> createState() =>
      _JourneyHistoryListScreenState();
}

class _JourneyHistoryListScreenState
    extends ConsumerState<JourneyHistoryListScreen> {
  final List<RecentJourneySummary> _journeys = [];
  bool _loading = true;
  bool _loadingMore = false;
  bool _hasMore = false;
  int? _nextOffset;
  String? _nextCursor;
  String? _error;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() => _load(reset: true));
  }

  Future<void> _load({required bool reset}) async {
    if (reset) {
      setState(() {
        _loading = true;
        _error = null;
      });
    } else {
      setState(() => _loadingMore = true);
    }
    final page = await ref
        .read(appControllerProvider.notifier)
        .loadRecentJourneyPage(
          limit: 10,
          offset: reset ? 0 : (_nextOffset ?? _journeys.length),
          cursor: reset ? null : _nextCursor,
        );
    if (!mounted) return;
    setState(() {
      if (page == null) {
        _error = 'Could not load journey history.';
      } else {
        if (reset) {
          _journeys
            ..clear()
            ..addAll(page.journeys);
        } else {
          _journeys.addAll(page.journeys);
        }
        _hasMore = page.hasMore;
        _nextOffset = page.nextOffset;
        _nextCursor = page.nextCursor;
        _error = null;
      }
      _loading = false;
      _loadingMore = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Journey history'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: _loading ? null : () => _load(reset: true),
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
                    Text(
                      'Completed and archived Circle journeys. Manual signals only, not live GPS.',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 12),
                    if (_error != null)
                      Text(_error!, style: Theme.of(context).textTheme.bodyMedium)
                    else if (_journeys.isEmpty)
                      Text(
                        'No completed journeys yet.',
                        style: Theme.of(context).textTheme.bodyMedium,
                      )
                    else ...[
                      for (final recent in _journeys)
                        Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ListTile(
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 8,
                            ),
                            leading: CircleAvatar(
                              child: Icon(
                                recent.isArchived
                                    ? Icons.inventory_2_outlined
                                    : Icons.check_circle_outline,
                              ),
                            ),
                            title: Text(
                              recent.circleName,
                              style: const TextStyle(fontWeight: FontWeight.w700),
                            ),
                            subtitle: Text(
                              [
                                recent.statusLabel,
                                DateFormat('EEE d MMM').format(
                                  recent.scheduledFor.toLocal(),
                                ),
                                ?recent.worksiteName?.trim().isNotEmpty == true
                                    ? recent.worksiteName!.trim()
                                    : null,
                              ].join(' · '),
                            ),
                            trailing: const Icon(Icons.chevron_right_rounded),
                            onTap: () =>
                                context.push('/journeys/${recent.id}'),
                          ),
                        ),
                      if (_hasMore) ...[
                        const SizedBox(height: 8),
                        OutlinedButton(
                          onPressed: _loadingMore
                              ? null
                              : () => _load(reset: false),
                          child: Text(
                            _loadingMore ? 'Loading…' : 'Load more journeys',
                          ),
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
