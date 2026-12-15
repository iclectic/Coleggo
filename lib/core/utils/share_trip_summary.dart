import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';

typedef TripSummarySharer = Future<ShareResult> Function(ShareParams params);

/// Opens the platform share sheet for a plain-text trip summary.
Future<void> shareTripSummary(
  BuildContext context, {
  required String summaryCopy,
  bool completed = false,
  TripSummarySharer? share,
}) async {
  final text = summaryCopy.trim();
  if (text.isEmpty) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Trip summary is not available to share yet.'),
        ),
      );
    }
    return;
  }

  final sharer = share ?? SharePlus.instance.share;
  try {
    await sharer(
      ShareParams(
        text: text,
        subject: completed
            ? 'Coleggo completed trip summary'
            : 'Coleggo journey summary',
      ),
    );
  } catch (_) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Could not open the share sheet. You can still copy the trip summary.',
          ),
        ),
      );
    }
  }
}
