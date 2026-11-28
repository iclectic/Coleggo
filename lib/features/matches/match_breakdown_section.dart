import 'package:flutter/material.dart';

import '../../data/models/match_result.dart';

/// Visual score factor bars for explainable matching.
class MatchBreakdownSection extends StatelessWidget {
  const MatchBreakdownSection({
    required this.breakdown,
    this.weightCaps = const {
      'worksite': 25,
      'area': 20,
      'time': 20,
      'days': 15,
      'role': 10,
      'seats': 5,
      'recurring': 5,
    },
    super.key,
  });

  final MatchBreakdown breakdown;
  final Map<String, int> weightCaps;

  @override
  Widget build(BuildContext context) {
    final rows = <({String label, int value, int cap})>[
      (label: 'Worksite', value: breakdown.worksite, cap: weightCaps['worksite'] ?? 25),
      (label: 'Area', value: breakdown.area, cap: weightCaps['area'] ?? 20),
      (label: 'Time', value: breakdown.time, cap: weightCaps['time'] ?? 20),
      (label: 'Days', value: breakdown.days, cap: weightCaps['days'] ?? 15),
      (label: 'Role', value: breakdown.role, cap: weightCaps['role'] ?? 10),
      (label: 'Seats', value: breakdown.seats, cap: weightCaps['seats'] ?? 5),
      (label: 'Recurring', value: breakdown.recurring, cap: weightCaps['recurring'] ?? 5),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Score breakdown',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w800,
              ),
        ),
        const SizedBox(height: 4),
        Text(
          'Each bar shows points earned against the maximum for that factor. Exact home addresses are never used.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: 12),
        for (final row in rows)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(row.label)),
                    Text('${row.value}/${row.cap}'),
                  ],
                ),
                const SizedBox(height: 4),
                ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(
                    value: row.cap == 0 ? 0 : (row.value / row.cap).clamp(0.0, 1.0),
                    minHeight: 8,
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
