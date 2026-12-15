# Pilot quiet chip when city-map share polling is in rate-limit backoff

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-poll-backoff-chip-1a1a`  
**Roadmap item:** 393

## Goal

When colleague pin network updates are paused for a rate limit, show a quiet chip so travellers know pins may be briefly stale while local ages still refresh.

## Delivered

1. `mapSharePollBackoffChipLabel` with remaining wait copy  
2. City map chip that explains the pause on tap  

## Privacy

Unchanged: informational UI only; no extra location reads.

## Deferred

Exact countdown animation; auto-dismiss animation when backoff ends beyond the existing age tick.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
