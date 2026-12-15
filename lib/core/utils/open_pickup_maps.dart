import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'pickup_maps.dart';

Future<void> openPickupInMaps(
  BuildContext context, {
  required double latitude,
  required double longitude,
  String? label,
}) async {
  final uri = buildPickupMapsUri(
    latitude: latitude,
    longitude: longitude,
    label: label,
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
