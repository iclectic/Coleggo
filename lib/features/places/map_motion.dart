import 'package:flutter/material.dart';

/// Whether city-map pin animations should stay still.
///
/// Honours the OS reduce-motion / disable-animations setting and an optional
/// Coleggo preference that forces reduced motion on this device.
bool prefersReducedMapMotion(
  BuildContext context, {
  bool userPrefersReduced = false,
}) {
  if (userPrefersReduced) return true;
  return MediaQuery.disableAnimationsOf(context);
}
