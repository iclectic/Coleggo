# Pilot restore the city-map overview when the landmark filter is cleared after a detail sheet

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-sheet-overview-1a1a`  
**Roadmap item:** 410

## Goal

When a curated landmark detail sheet closes and the landmark filter is empty, restore the city-map overview instead of leaving the camera on the last focused pickup.

## Delivered

1. `shouldRestoreLandmarkFilterOverviewAfterSheet` for the empty-filter case  
2. Closing the landmark sheet always schedules a camera fit, which restores the overview when the filter is cleared  

## Privacy

Unchanged: local camera timing only.

## Deferred

Immediate (non-debounced) overview restore. Remembering zoom before the sheet opened **Done** in item 411.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
