# Pilot open worksite destination in external Maps

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-worksite-maps-1a1a`  
**Roadmap item:** 234

## Goal

Let colleagues open the shared worksite destination in Google Maps (or another maps app) from the trip card and Circle details, without embedding a live map SDK or storing home coordinates.

## Delivered

1. `buildWorksiteMapsUri` helper for Google Maps text search of worksite (+ workplace)  
2. `url_launcher` open action on home trip card and Circle details  
3. Unit coverage for URL building  

## Deferred

In-app interactive map, live driver location, traffic ETA, and stored worksite pin coordinates.

## Proof

```bash
flutter test test/worksite_maps_test.dart
dart analyze lib/core/utils/worksite_maps.dart lib/core/utils/open_worksite_maps.dart lib/features/home/home_screen.dart lib/features/circles/circle_details_screen.dart
```
