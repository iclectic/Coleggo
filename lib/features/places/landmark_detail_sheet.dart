import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/utils/open_pickup_maps.dart';
import '../../data/models/meeting_place.dart';

/// Bottom sheet for a curated public pickup landmark on the city map.
Future<void> showLandmarkDetailSheet(
  BuildContext context, {
  required MeetingPlaceSuggestion place,
}) {
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    builder: (context) => LandmarkDetailSheet(place: place),
  );
}

class LandmarkDetailSheet extends StatelessWidget {
  const LandmarkDetailSheet({super.key, required this.place});

  final MeetingPlaceSuggestion place;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final coords =
        '${place.approxLatitude.toStringAsFixed(4)}, ${place.approxLongitude.toStringAsFixed(4)}';

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              place.label,
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${place.locality} · public landmark',
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Approximate coordinates $coords. Exact home addresses are never shown.',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: () => openPickupInMaps(
                context,
                latitude: place.approxLatitude,
                longitude: place.approxLongitude,
                label: place.label,
              ),
              icon: const Icon(Icons.map_outlined),
              label: const Text('Open in Maps'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () async {
                await Clipboard.setData(ClipboardData(text: coords));
                if (!context.mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Approximate coordinates copied.'),
                  ),
                );
              },
              icon: const Icon(Icons.copy),
              label: const Text('Copy approximate coordinates'),
            ),
          ],
        ),
      ),
    );
  }
}
