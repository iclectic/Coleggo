import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'worksite_maps.dart';

Future<void> openWorksiteInMaps(
  BuildContext context, {
  required String worksiteName,
  String? workplaceName,
  double? latitude,
  double? longitude,
}) async {
  final trimmed = worksiteName.trim();
  if (trimmed.isEmpty && (latitude == null || longitude == null)) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('No worksite name is available to open in Maps.'),
        ),
      );
    }
    return;
  }
  final uri = buildWorksiteMapsUri(
    worksiteName: trimmed.isEmpty ? 'Worksite' : trimmed,
    workplaceName: workplaceName,
    latitude: latitude,
    longitude: longitude,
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
