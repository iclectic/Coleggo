# Pilot pause city-map share polling when another route covers the map

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-poll-route-cover-1a1a`  
**Roadmap item:** 391

## Goal

Stop the city-map age/share refresh timer when another navigator route covers the map, and catch up when the map is visible again.

## Delivered

1. Shared `coleggoRouteObserver` wired into `GoRouter`  
2. City map implements `RouteAware` to pause on `didPushNext` and resume on `didPopNext`  
3. `shouldRunPeerPinRefreshTimer` honours `mapRouteCovered`  

## Privacy

Fewer share polls while the traveller is on another screen.

## Deferred

Pause for modal bottom sheets that are not page routes; rate-limit backoff.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/app/route_observer.dart lib/app/router.dart lib/features/places/journey_map_screen.dart lib/features/places/journey_map_points.dart
```
