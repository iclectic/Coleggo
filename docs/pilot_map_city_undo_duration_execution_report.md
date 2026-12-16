# Pilot keep preferred city-change Undo snack visible longer

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-undo-duration-1a1a`  
**Roadmap item:** 420

## Goal

Give travellers a little more time to tap Undo after a preferred city change by keeping that confirmation snack on screen longer when Undo is offered.

## Delivered

1. `kPreferredCityChangeUndoSnackDuration` (6s) vs `kPreferredCitySavedSnackDuration` (4s)  
2. `preferredCitySavedSnackDuration` picks the longer duration when Undo is available  
3. City picker and map snacks use the helper  

## Privacy

Unchanged.

## Deferred

Make Undo snack duration a user preference. Mentioning Undo in snack copy **Done** in item 421.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart
```
