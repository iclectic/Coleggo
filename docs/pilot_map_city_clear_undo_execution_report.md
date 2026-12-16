# Pilot undo when preferred city change clears city-map local state

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-clear-undo-1a1a`  
**Roadmap item:** 418

## Goal

When changing preferred city clears a stored landmark filter or remembered camera, offer Undo on the confirmation snack so travellers can restore that local map state.

## Delivered

1. `ClearedCityMapLocalState` snapshot captured before clearing  
2. `restoreClearedCityMapLocalState` writes the snapshot back  
3. `shouldOfferPreferredCityClearUndo` gates the Undo action  
4. City picker and map flows show Undo when there is something to restore  

## Privacy

Local device storage only; undo restores approximate camera and search text already held on device.

## Deferred

Undoing the preferred city switch itself **Done** in item 419. Syncing local map state across devices.

## Proof

```bash
flutter test test/map_camera_prefs_test.dart test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/data/services/map_camera_prefs.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart lib/features/state/app_controller.dart
```
