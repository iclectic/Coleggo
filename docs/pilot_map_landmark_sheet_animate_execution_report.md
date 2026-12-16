# Pilot animate restoring remembered city-map camera after a landmark detail sheet

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-sheet-animate-1a1a`  
**Roadmap item:** 413

## Goal

Animate restoring the remembered city-map camera (centre, zoom and rotation) after a curated landmark detail sheet closes, so travellers see a smooth return rather than a snap, while honouring reduced-motion preferences.

## Delivered

1. `kLandmarkCameraRestoreDuration` and `shouldAnimateRememberedMapCameraRestore`  
2. Animated `moveAndRotate` restore via a short `AnimationController`  
3. Instant snap when reduced motion is preferred  

## Privacy

Unchanged: local camera state only.

## Deferred

Persisting remembered camera across app restarts **Done** in item 414.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart lib/features/places/map_motion.dart
```
