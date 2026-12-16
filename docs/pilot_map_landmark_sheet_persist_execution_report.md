# Pilot persist remembered city-map camera across app restarts

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-sheet-persist-1a1a`  
**Roadmap item:** 414

## Goal

Persist the last city-map camera (centre, zoom and rotation) per preferred city so travellers return to the same overview after restarting the app, without overriding an active landmark filter.

## Delivered

1. `MapCameraPrefs` stores cameras keyed by city id  
2. Encode/decode helpers for `RememberedMapCamera`  
3. Debounced save on map move/rotate end when the filter is empty  
4. Persist when remembering the camera before a landmark sheet  
5. Restore persisted camera on load when no filter fit applies  

## Privacy

Local device storage only; approximate camera state, no peer coordinates.

## Deferred

Syncing camera state across devices. Clearing camera prefs when switching preferred city **Done** in item 415.

## Proof

```bash
flutter test test/journey_map_points_test.dart test/map_camera_prefs_test.dart
flutter analyze --no-pub --no-fatal-infos lib/data/services/map_camera_prefs.dart lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart lib/features/state/providers.dart
```
