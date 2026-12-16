# Pilot undo the preferred city switch from the confirmation snack

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-switch-undo-1a1a`  
**Roadmap item:** 419

## Goal

When travellers change preferred city, Undo on the confirmation snack switches back to the previous city and restores any cleared landmark filter or camera for the city they briefly selected.

## Delivered

1. `PreferredCityChangeUndo` carries the previous city plus cleared local state  
2. `undoPreferredCityChange` restores preferred city without re-clearing  
3. City picker and map snacks undo the switch itself  

## Privacy

Local device storage only.

## Deferred

Syncing preferred city undo across devices. Longer Undo snack visibility **Done** in item 420.

## Proof

```bash
flutter test test/map_camera_prefs_test.dart test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/data/services/map_camera_prefs.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart lib/features/state/app_controller.dart
```
