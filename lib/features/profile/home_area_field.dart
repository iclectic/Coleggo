import 'package:flutter/material.dart';

import '../../core/utils/home_area.dart';

/// Broad home-area entry with optional colleague suggestions.
class HomeAreaField extends StatelessWidget {
  const HomeAreaField({
    super.key,
    required this.controller,
    required this.suggestions,
    required this.onSuggestion,
    this.loading = false,
  });

  final TextEditingController controller;
  final List<String> suggestions;
  final ValueChanged<String> onSuggestion;
  final bool loading;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextFormField(
          controller: controller,
          textCapitalization: TextCapitalization.words,
          decoration: InputDecoration(
            labelText: 'Approximate home area',
            hintText: 'Neighbourhood or town',
            prefixIcon: const Icon(Icons.near_me_outlined),
            helperText: loading
                ? 'Loading areas colleagues already use at this worksite…'
                : 'Broad area only. Never a street address.',
          ),
          validator: (value) => homeAreaValidationError(value ?? ''),
        ),
        if (suggestions.isNotEmpty) ...[
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final area in suggestions.take(8))
                ActionChip(
                  label: Text(area),
                  onPressed: () => onSuggestion(area),
                ),
            ],
          ),
        ],
      ],
    );
  }
}
