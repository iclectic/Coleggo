# Pilot fit the city-map camera when a landmark spelling suggestion is applied

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-fit-1a1a`  
**Roadmap item:** 406

## Goal

When travellers tap a landmark spelling suggestion, move the city-map camera onto that curated public pickup immediately so the fix is visible without waiting for the typing debounce.

## Delivered

1. `landmarkSuggestionCameraPoint` and `kLandmarkSuggestionFocusZoom` for the applied suggestion  
2. Applying a suggestion cancels the filter-fit debounce and focuses the map on that landmark  

## Privacy

Unchanged: camera moves only to already-loaded curated public landmark coordinates.

## Deferred

Animated camera tween. Opening the landmark sheet after focus **Done** in item 407.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
