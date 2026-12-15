# Pilot pickup-to-worksite directions in external Maps

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-commute-directions-1a1a`  
**Roadmap item:** 235

## Goal

Let colleagues open a suggested driving route from the agreed public pickup landmark to the shared worksite in Google Maps, without live tracking or an embedded map SDK.

## Delivered

1. `buildCommuteDirectionsUri` helper for Google Maps directions URLs  
2. `url_launcher` open action on home trip card and Circle details when landmark coords and worksite name exist  
3. Unit coverage for URL building  

## Deferred

In-app interactive map, live driver location, traffic ETA, and turn-by-turn guidance inside Coleggo.

## Proof

```bash
flutter test test/commute_directions_test.dart test/features/commute_circles_test.dart
dart analyze lib/core/utils/commute_directions.dart lib/core/utils/open_commute_directions.dart lib/features/home/home_screen.dart lib/features/circles/circle_details_screen.dart
```
