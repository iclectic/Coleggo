# Pilot mention Undo in preferred city-change snack copy

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-undo-copy-1a1a`  
**Roadmap item:** 421

## Goal

When the preferred city-change snack offers Undo, mention that action in the snack copy so travellers notice they can switch back.

## Delivered

1. `preferredCitySavedSnackMessage` appends `Tap Undo to switch back.` when Undo is available  
2. City picker and map snacks pass `offerSwitchUndo` into the copy helper  

## Privacy

Unchanged.

## Deferred

Localising Undo hint copy. Naming the previous city in the hint **Done** in item 422.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart
```
