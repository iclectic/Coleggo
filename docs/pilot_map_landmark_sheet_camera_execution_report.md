# Pilot remember the city-map camera before opening a landmark detail sheet

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-sheet-camera-1a1a`  
**Roadmap item:** 411

## Goal

Remember the city-map camera before focusing a curated landmark detail sheet, then restore that view when the sheet closes and the landmark filter is empty.

## Delivered

1. Capture map centre and zoom before moving to the landmark  
2. `shouldRestoreRememberedMapCamera` restores that camera when the filter is empty  
3. An active landmark filter still re-frames matching pickups after the sheet closes  

## Privacy

Unchanged: local camera coordinates only; no new location reads.

## Deferred

Persisting remembered camera across app restarts. Restoring rotation as well as centre and zoom **Done** in item 412.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
