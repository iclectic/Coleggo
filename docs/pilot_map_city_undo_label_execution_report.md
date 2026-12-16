# Pilot use the previous city's full display label in the Undo snack hint

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-undo-label-1a1a`  
**Roadmap item:** 423

## Goal

Disambiguate the Undo hint by naming the previous city with its country, for example `Munich, Germany`, so same-named cities are not confused.

## Delivered

1. `preferredCitySavedSnackMessage` takes `previousCityLabel` instead of a bare name  
2. City picker and map snacks pass `WorldCity.displayLabel` for the previous city  

## Privacy

Uses the curated city display label already stored locally.

## Deferred

Showing the current city's full label in the main snack line **Done** in item 424.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart
```
