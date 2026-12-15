import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'commute_directions.dart';

Future<void> openCommuteDirectionsInMaps(
  BuildContext context, {
  required double originLatitude,
  required double originLongitude,
  required String worksiteName,
  String? workplaceName,
  String? originLabel,
  double? destinationLatitude,
  double? destinationLongitude,
}) async {
  final trimmedWorksite = worksiteName.trim();
  if (trimmedWorksite.isEmpty &&
      (destinationLatitude == null || destinationLongitude == null)) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'No worksite name is available for commute directions.',
          ),
        ),
      );
    }
    return;
  }
  final uri = buildCommuteDirectionsUri(
    originLatitude: originLatitude,
    originLongitude: originLongitude,
    worksiteName: trimmedWorksite.isEmpty ? 'Worksite' : trimmedWorksite,
    workplaceName: workplaceName,
    originLabel: originLabel,
    destinationLatitude: destinationLatitude,
    destinationLongitude: destinationLongitude,
  );
  final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
  if (!launched && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Could not open Maps. Check that a maps app or browser is available.',
        ),
      ),
    );
  }
}
