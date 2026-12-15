# Pilot auto-refresh peer pin age labels on the city map

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-peer-age-refresh-1a1a`  
**Roadmap item:** 388

## Goal

Keep peer pin freshness labels current while the city map stays open, without forcing a full data reload.

## Delivered

1. 30-second tick that recomputes age labels when journey pins have `sharedAt` or are stale  
2. Timer starts after map load when needed and cancels on dispose or when pins no longer need ages  

## Privacy

Unchanged: only recomputes local relative age strings; no extra location reads.

## Deferred

Pulling fresh share payloads on the same timer; configurable refresh interval.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
