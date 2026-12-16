# Pilot pause landmark filter camera fits while a detail sheet is open

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-sheet-pause-1a1a`  
**Roadmap item:** 408

## Goal

While a curated landmark detail sheet is open on the city map, do not let landmark-filter camera fits move the map underneath the sheet.

## Delivered

1. `shouldScheduleLandmarkFilterFit` gates fits when the landmark sheet is open  
2. Opening a landmark cancels pending filter-fit timers and blocks new ones until the sheet closes  

## Privacy

Unchanged: local UI timing only.

## Deferred

Pausing peer-pin poll chips similarly. Re-running a pending filter fit after the sheet closes **Done** in item 409.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
