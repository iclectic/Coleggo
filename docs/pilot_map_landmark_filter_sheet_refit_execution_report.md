# Pilot re-apply the landmark filter camera fit after the detail sheet closes

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-sheet-refit-1a1a`  
**Roadmap item:** 409

## Goal

After a curated landmark detail sheet closes, restore the city-map camera to the active landmark filter results when a filter is still set.

## Delivered

1. `shouldRefitLandmarkFilterAfterSheet` when a non-empty filter remains  
2. Closing the landmark sheet schedules the existing filter camera fit  

## Privacy

Unchanged: local camera timing only.

## Deferred

Immediate (non-debounced) refit. Restoring overview when the filter is empty after sheet close **Done** in item 410.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
