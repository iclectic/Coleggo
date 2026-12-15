# Pilot prefer device location when ranking landmark spelling suggestions

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-device-1a1a`  
**Roadmap item:** 402

## Goal

When the city map knows an approximate device point, rank landmark spelling suggestions from that point so nearby public pickups surface first.

## Delivered

1. `landmarkSuggestionNearPoint` chooses device coordinates when present, otherwise the preferred city centre  
2. City map passes that origin into `suggestLandmarkSpellings`  

## Privacy

Unchanged: uses the approximate device point already shown on the map; no new GPS reads for suggestions alone.

## Deferred

Tuning the suggestion radius when ranking from the device; offline caching of accepted suggestions. Distance on chips **Done** in item 403.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
