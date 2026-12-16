# Pilot quiet snack when city-map local state is cleared by a preferred city change

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-clear-snack-1a1a`  
**Roadmap item:** 417

## Goal

When changing preferred city clears persisted map search and camera, confirm with one quiet snack so travellers know the overview was reset.

## Delivered

1. `preferredCitySavedSnackMessage` notes cleared local map state when relevant  
2. `savePreferredCity` returns whether clearing happened  
3. City picker, map detect and mismatch accept use the quiet snack copy  

## Privacy

Unchanged: local state clearing only; snack does not expose coordinates.

## Deferred

Undo for city-change clearing **Done** in item 418. Syncing local map state across devices.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart lib/features/state/app_controller.dart
```
