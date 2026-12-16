# Pilot name the previous preferred city in the Undo snack hint

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-undo-name-1a1a`  
**Roadmap item:** 422

## Goal

When the preferred city-change snack offers Undo, name the previous city in the hint so travellers know where Undo will take them.

## Delivered

1. `preferredCitySavedSnackMessage` accepts `previousCityName`  
2. Hint becomes `Tap Undo to switch back to {city}.` when a name is present  
3. City picker and map snacks pass the previous city name from the undo payload  

## Privacy

Uses the curated city display name already stored locally.

## Deferred

Using full display labels (city plus country) in the Undo hint **Done** in item 423.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart
```
