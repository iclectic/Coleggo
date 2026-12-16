# Pilot clear persisted city-map camera when preferred city changes

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-camera-clear-city-1a1a`  
**Roadmap item:** 415

## Goal

When travellers change their preferred map city, clear that city's persisted camera so the map opens with a fresh pin fit instead of an old viewport from a previous visit.

## Delivered

1. `shouldClearPersistedMapCameraOnPreferredCityChange` gates clearing on a real city id change  
2. `savePreferredCity` clears the newly preferred city's `MapCameraPrefs` entry  

## Privacy

Local device storage only; clearing reduces retained approximate camera state.

## Deferred

Clearing landmark filters on city change **Done** in item 416. Syncing camera prefs across devices.

## Proof

```bash
flutter test test/map_camera_prefs_test.dart
flutter analyze --no-pub --no-fatal-infos lib/data/services/map_camera_prefs.dart lib/features/state/app_controller.dart
```
