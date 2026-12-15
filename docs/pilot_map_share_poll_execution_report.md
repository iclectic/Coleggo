# Pilot reload journey location shares on the city map age tick

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-share-poll-1a1a`  
**Roadmap item:** 389

## Goal

On the same 30-second city-map refresh tick, quietly reload journey location shares so colleague pins stay current without a manual Refresh.

## Delivered

1. Backend journey maps poll `loadJourneyLocationShares` on the age-refresh timer  
2. Local/demo maps still only recompute age labels when pins need them  
3. Shared helpers decide when to poll vs age-only tick  

## Privacy

Unchanged: still journey-opt-in approximate pins only; no continuous home GPS.

## Deferred

Backoff when the share endpoint rate-limits; pause polling when the app is backgrounded.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
