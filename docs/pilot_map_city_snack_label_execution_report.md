# Pilot use the new city's full display label in the city-change snack

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-city-snack-label-1a1a`  
**Roadmap item:** 424

## Goal

Match the Undo hint by naming the newly framed city with its country in the main snack line, for example `Maps will frame around Berlin, Germany.`

## Delivered

1. City picker, device detect and mismatch accept pass `WorldCity.displayLabel` into the snack copy  
2. Copy helpers documented to accept a full label  

## Privacy

Uses the curated city display label already stored locally.

## Deferred

Showing the previous city's label when no Undo is offered.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/city_screen.dart lib/features/places/journey_map_screen.dart
```
