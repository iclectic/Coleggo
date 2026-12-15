# Pilot back off city-map share polling after rate-limit responses

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-poll-backoff-1a1a`  
**Roadmap item:** 392

## Goal

When journey location-share polls hit a rate limit, pause further share polls for the Retry-After window while still refreshing local age labels.

## Delivered

1. Share-poll backoff helpers using existing Retry-After message parsing  
2. City map skips network share reloads until the backoff window ends  
3. `loadJourneyLocationShares` surfaces `handleDioError` wait copy for 429s  

## Privacy

Unchanged: still journey-opt-in approximate pins only.

## Deferred

Exponential backoff stacks; surfacing a quiet “paused briefly” chip on the map.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart lib/features/state/app_controller.dart
```
