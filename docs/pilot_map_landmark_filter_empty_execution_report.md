# Pilot quiet empty state when the landmark filter matches nothing

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-empty-1a1a`  
**Roadmap item:** 397

## Goal

When a city-map landmark filter is active but matches no curated public pickups, show a quiet empty state so travellers know why pins disappeared.

## Delivered

1. `landmarkFilterEmptyLabel` for the empty-filter case  
2. Quiet chip on the city map when the filter has no hits  

## Privacy

Unchanged: informational UI over local curated landmarks only.

## Deferred

Suggested alternative spellings; clearing the filter from the empty chip.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
