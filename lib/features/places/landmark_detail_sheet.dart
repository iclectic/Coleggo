import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/utils/open_pickup_maps.dart';
import '../../data/models/meeting_place.dart';

/// Circle the current user can bind a public landmark to as organiser.
class LandmarkBindTarget {
  const LandmarkBindTarget({
    required this.circleId,
    required this.circleName,
  });

  final String circleId;
  final String circleName;
}

/// Bottom sheet for a curated public pickup landmark on the city map.
Future<void> showLandmarkDetailSheet(
  BuildContext context, {
  required MeetingPlaceSuggestion place,
  List<LandmarkBindTarget> bindTargets = const [],
  Future<void> Function(LandmarkBindTarget target)? onBindMeetingPoint,
}) {
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    builder: (context) => LandmarkDetailSheet(
      place: place,
      bindTargets: bindTargets,
      onBindMeetingPoint: onBindMeetingPoint,
    ),
  );
}

class LandmarkDetailSheet extends StatefulWidget {
  const LandmarkDetailSheet({
    super.key,
    required this.place,
    this.bindTargets = const [],
    this.onBindMeetingPoint,
  });

  final MeetingPlaceSuggestion place;
  final List<LandmarkBindTarget> bindTargets;
  final Future<void> Function(LandmarkBindTarget target)? onBindMeetingPoint;

  @override
  State<LandmarkDetailSheet> createState() => _LandmarkDetailSheetState();
}

class _LandmarkDetailSheetState extends State<LandmarkDetailSheet> {
  bool _binding = false;
  String? _selectedCircleId;

  @override
  void initState() {
    super.initState();
    if (widget.bindTargets.isNotEmpty) {
      _selectedCircleId = widget.bindTargets.first.circleId;
    }
  }

  Future<void> _bind() async {
    final onBind = widget.onBindMeetingPoint;
    final targets = widget.bindTargets;
    if (onBind == null || targets.isEmpty) return;
    LandmarkBindTarget target = targets.first;
    for (final item in targets) {
      if (item.circleId == _selectedCircleId) {
        target = item;
        break;
      }
    }
    setState(() => _binding = true);
    try {
      await onBind(target);
      if (!mounted) return;
      if (Navigator.of(context).canPop()) {
        Navigator.of(context).pop();
      }
    } finally {
      if (mounted) setState(() => _binding = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final place = widget.place;
    final coords =
        '${place.approxLatitude.toStringAsFixed(4)}, ${place.approxLongitude.toStringAsFixed(4)}';
    final canBind =
        widget.bindTargets.isNotEmpty && widget.onBindMeetingPoint != null;

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          4,
          20,
          24 + MediaQuery.viewInsetsOf(context).bottom,
        ),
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
            if (canBind) ...[
              const SizedBox(height: 16),
              Text(
                'Use as Circle meeting point',
                style: theme.textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Sets the public landmark for a Circle you organise. Colleagues see this instead of any home address.',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 8),
              if (widget.bindTargets.length == 1)
                Text(widget.bindTargets.first.circleName)
              else
                DropdownButtonFormField<String>(
                  value: _selectedCircleId,
                  items: [
                    for (final target in widget.bindTargets)
                      DropdownMenuItem(
                        value: target.circleId,
                        child: Text(target.circleName),
                      ),
                  ],
                  onChanged: _binding
                      ? null
                      : (value) => setState(() => _selectedCircleId = value),
                  decoration: const InputDecoration(
                    labelText: 'Circle',
                  ),
                ),
              const SizedBox(height: 8),
              FilledButton.tonalIcon(
                onPressed: _binding ? null : _bind,
                icon: _binding
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.groups_outlined),
                label: Text(
                  widget.bindTargets.length == 1
                      ? 'Set for ${widget.bindTargets.first.circleName}'
                      : 'Set as meeting point',
                ),
              ),
            ],
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: _binding
                  ? null
                  : () => openPickupInMaps(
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
              onPressed: _binding
                  ? null
                  : () async {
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
