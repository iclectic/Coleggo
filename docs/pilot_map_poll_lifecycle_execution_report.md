# Pilot pause city-map share polling while backgrounded

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-poll-lifecycle-1a1a`  
**Roadmap item:** 390

## Goal

Stop the city-map age/share refresh timer while Coleggo is backgrounded, and catch up once the app returns to the foreground.

## Delivered

1. `WidgetsBindingObserver` on the city map pauses the refresh timer off-resume  
2. Returning to the foreground restarts the timer and runs one immediate tick  
3. `shouldRunPeerPinRefreshTimer` honours an `appInForeground` flag  

## Privacy

Fewer background network reads for journey location shares.

## Deferred

Backoff after rate-limit responses; pause when the map route is covered by another screen but the app stays resumed.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
