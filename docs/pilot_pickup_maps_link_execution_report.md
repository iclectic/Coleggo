# Pilot open pickup in external Maps

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-pickup-maps-link-1a1a`  
**Roadmap item:** 231

## Goal

Let colleagues open an agreed curated UK public pickup landmark in Google Maps (or another maps app) from the trip card and Circle details, without embedding a live map SDK.

## Delivered

1. `buildPickupMapsUri` helper for Google Maps search URLs  
2. `url_launcher` open action on home trip card and Circle details when landmark coords exist  
3. Android intent queries for `https` and `geo`  
4. Unit coverage for URL building  

## Deferred

In-app interactive map, live driver location, and traffic ETA.

## Proof

```bash
flutter test test/pickup_maps_test.dart
dart analyze lib/core/utils/pickup_maps.dart lib/core/utils/open_pickup_maps.dart lib/features/home/home_screen.dart lib/features/circles/circle_details_screen.dart
```
