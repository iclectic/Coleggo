# Pilot show how far suggested landmarks are from the ranking origin

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-distance-1a1a`  
**Roadmap item:** 403

## Goal

When the city map offers landmark spelling suggestions, show how far each curated pickup is from the ranking origin so travellers can judge which typo fix is nearest.

## Delivered

1. `landmarkSuggestionDistanceLabel` for quiet kilometre copy  
2. Suggestion chips include distance from the device or preferred city origin  

## Privacy

Unchanged: distance uses approximate public landmark coordinates and the ranking origin already on the map.

## Deferred

Walking-time estimates; collapsing very long landmark labels when distance is shown.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
