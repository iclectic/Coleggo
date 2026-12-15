# Pilot reduced-motion preference for city-map pin animations

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-reduced-motion-1a1a`  
**Roadmap item:** 382

## Goal

Let people keep city-map meeting pins still when motion is distracting, while still honouring the OS reduce-motion / disable-animations setting.

## Delivered

1. Device-local `Reduce map motion` toggle under Settings → Appearance  
2. `prefersReducedMapMotion` helper that combines OS and Coleggo preferences  
3. `PulsingMeetingPin` shows a static indigo halo instead of animating when reduced  

## Privacy

Unchanged: preference is stored on-device only; no location data involved.

## Deferred

Syncing the preference to the server account; applying reduced motion to other future map animations.

## Proof

```bash
flutter test test/map_motion_prefs_test.dart test/pulsing_meeting_pin_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/pulsing_meeting_pin.dart lib/features/places/map_motion.dart lib/data/services/map_motion_prefs.dart lib/features/profile/settings_safety_screen.dart
```
