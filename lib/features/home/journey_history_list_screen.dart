import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../core/constants/app_constants.dart';
import '../../data/models/recent_journey.dart';
import '../../data/services/journey_history_filter_prefs.dart';
import '../state/providers.dart';

enum _HistoryStateFilter { all, completed, archived }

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
  _HistoryStateFilter _stateFilter = _HistoryStateFilter.all;
  String? _circleId;
  String? _from;
  String? _to;
  bool _restoredPrefs = false;

  String get _stateQuery => switch (_stateFilter) {
        _HistoryStateFilter.completed => 'completed',
        _HistoryStateFilter.archived => 'archived',
        _HistoryStateFilter.all => 'all',
      };

  JourneyHistoryFilterPrefs get _prefs =>
      JourneyHistoryFilterPrefs(ref.read(sharedPreferencesProvider));

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(_restoreAndLoad);
  }

  Future<void> _restoreAndLoad() async {
    if (!_restoredPrefs) {
      final prefs = _prefs;
      final savedState = prefs.loadStateFilter();
      final savedCircleId = prefs.loadCircleId();
      final savedFrom = prefs.loadFrom();
      final savedTo = prefs.loadTo();
      final circles = ref.read(appControllerProvider).circles;
      final circleStillValid = savedCircleId == null
          || circles.any((circle) => circle.id == savedCircleId);
      setState(() {
        _stateFilter = switch (savedState) {
          'completed' => _HistoryStateFilter.completed,
          'archived' => _HistoryStateFilter.archived,
          _ => _HistoryStateFilter.all,
        };
        _circleId = circleStillValid ? savedCircleId : null;
        _from = savedFrom;
        _to = savedTo;
        _restoredPrefs = true;
      });
    }
    await _load(reset: true);
  }

  Future<void> _persistFilters() async {
    await _prefs.save(
      state: _stateQuery,
      circleId: _circleId,
      from: _from,
      to: _to,
    );
  }

  String _formatDay(DateTime day) {
    final y = day.year.toString().padLeft(4, '0');
    final m = day.month.toString().padLeft(2, '0');
    final d = day.day.toString().padLeft(2, '0');
    return '$y-$m-$d';
  }

  DateTime? _parseDay(String? raw) {
    final trimmed = raw?.trim();
    if (trimmed == null || trimmed.isEmpty) return null;
    final parsed = DateTime.tryParse(trimmed);
    if (parsed == null) return null;
    return DateTime(parsed.year, parsed.month, parsed.day);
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
          state: _stateQuery,
          circleId: _circleId,
          from: _from,
          to: _to,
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

  void _onStateFilterChanged(Set<_HistoryStateFilter> next) {
    if (next.isEmpty) return;
    final selected = next.first;
    if (selected == _stateFilter) return;
    setState(() => _stateFilter = selected);
    _persistFilters();
    _load(reset: true);
  }

  void _onCircleFilterChanged(String? next) {
    final normalised = next?.trim();
    final circleId =
        normalised == null || normalised.isEmpty || normalised == 'all'
            ? null
            : normalised;
    if (circleId == _circleId) return;
    setState(() => _circleId = circleId);
    _persistFilters();
    _load(reset: true);
  }

  void _onPresetSelected(JourneyHistoryFilterPreset preset) {
    final nextState = switch (preset.state) {
      'completed' => _HistoryStateFilter.completed,
      'archived' => _HistoryStateFilter.archived,
      _ => _HistoryStateFilter.all,
    };
    final nextCircle = preset.circleId?.trim();
    final circleId =
        nextCircle == null || nextCircle.isEmpty ? null : nextCircle;
    if (nextState == _stateFilter && circleId == _circleId) return;
    setState(() {
      _stateFilter = nextState;
      _circleId = circleId;
    });
    _persistFilters();
    _load(reset: true);
  }

  Future<void> _pickFromDate() async {
    final initial = _parseDay(_from) ?? DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 365)),
      helpText: 'From date',
    );
    if (picked == null || !mounted) return;
    setState(() => _from = _formatDay(picked));
    await _persistFilters();
    await _load(reset: true);
  }

  Future<void> _pickToDate() async {
    final initial = _parseDay(_to) ?? DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 365)),
      helpText: 'To date',
    );
    if (picked == null || !mounted) return;
    setState(() => _to = _formatDay(picked));
    await _persistFilters();
    await _load(reset: true);
  }

  Future<void> _clearDateRange() async {
    if (_from == null && _to == null) return;
    setState(() {
      _from = null;
      _to = null;
    });
    await _persistFilters();
    await _load(reset: true);
  }

  String get _emptyMessage {
    final circleScoped = _circleId != null;
    final dateScoped = _from != null || _to != null;
    if (_stateFilter == _HistoryStateFilter.archived) {
      if (dateScoped) {
        return circleScoped
            ? 'No archived journeys for this Circle in that date range.'
            : 'No archived journeys in that date range.';
      }
      return circleScoped
          ? 'No archived journeys for this Circle yet.'
          : 'No archived journeys yet.';
    }
    if (_stateFilter == _HistoryStateFilter.completed) {
      if (dateScoped) {
        return circleScoped
            ? 'No completed journeys for this Circle in that date range.'
            : 'No completed journeys in that date range.';
      }
      return circleScoped
          ? 'No completed journeys for this Circle yet.'
          : 'No completed journeys yet.';
    }
    if (dateScoped) {
      return circleScoped
          ? 'No completed journeys for this Circle in that date range.'
          : 'No completed journeys in that date range.';
    }
    return circleScoped
        ? 'No completed journeys for this Circle yet.'
        : 'No completed journeys yet.';
  }

  @override
  Widget build(BuildContext context) {
    final appState = ref.watch(appControllerProvider);
    final circles = appState.circles;
    final activeCircleId = appState.activeCircleId;
    String? activeCircleName;
    for (final circle in circles) {
      if (circle.id == activeCircleId) {
        activeCircleName = circle.name;
        break;
      }
    }
    final presets = buildJourneyHistoryFilterPresets(
      activeCircleId: activeCircleId,
      activeCircleName: activeCircleName,
    );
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
                    Text(
                      'Quick filters',
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final preset in presets)
                          FilterChip(
                            label: Text(preset.label),
                            selected: preset.matches(
                              state: _stateQuery,
                              circleId: _circleId,
                            ),
                            onSelected: _loading
                                ? null
                                : (_) => _onPresetSelected(preset),
                          ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    SegmentedButton<_HistoryStateFilter>(
                      segments: const [
                        ButtonSegment(
                          value: _HistoryStateFilter.all,
                          label: Text('All'),
                        ),
                        ButtonSegment(
                          value: _HistoryStateFilter.completed,
                          label: Text('Completed'),
                        ),
                        ButtonSegment(
                          value: _HistoryStateFilter.archived,
                          label: Text('Archived'),
                        ),
                      ],
                      selected: {_stateFilter},
                      onSelectionChanged: _onStateFilterChanged,
                    ),
                    if (circles.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      InputDecorator(
                        decoration: const InputDecoration(
                          labelText: 'Circle',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            isExpanded: true,
                            value: _circleId ?? 'all',
                            items: [
                              const DropdownMenuItem(
                                value: 'all',
                                child: Text('All Circles'),
                              ),
                              for (final circle in circles)
                                DropdownMenuItem(
                                  value: circle.id,
                                  child: Text(circle.name),
                                ),
                            ],
                            onChanged: _loading ? null : _onCircleFilterChanged,
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),
                    Text(
                      'Scheduled date',
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        OutlinedButton(
                          onPressed: _loading ? null : _pickFromDate,
                          child: Text(
                            _from == null ? 'From date' : 'From $_from',
                          ),
                        ),
                        OutlinedButton(
                          onPressed: _loading ? null : _pickToDate,
                          child: Text(
                            _to == null ? 'To date' : 'To $_to',
                          ),
                        ),
                        if (_from != null || _to != null)
                          TextButton(
                            onPressed: _loading ? null : _clearDateRange,
                            child: const Text('Clear dates'),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    if (_error != null)
                      Text(_error!, style: Theme.of(context).textTheme.bodyMedium)
                    else if (_journeys.isEmpty)
                      Text(
                        _emptyMessage,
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
