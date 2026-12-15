# Pilot filter curated pickup chips by landmark search on the city map

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-1a1a`  
**Roadmap item:** 394

## Goal

Let travellers narrow densified public pickup pins and chips on the city map with a free-text landmark filter.

## Delivered

1. `filterPlacesByLandmarkQuery` matching label or locality  
2. City map search field that filters curated pickup markers and chips  
3. Clear control when a filter is active  

## Privacy

Unchanged: filter is local over already-loaded curated public landmarks.

## Deferred

Persisting the last landmark filter per city; server-side meeting-place query from the map field.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
