# Pilot detect preferred city from the city map screen

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-detect-city-1a1a`  
**Roadmap item:** 384

## Goal

Let travellers reframe the embedded city map around their current world city with a one-shot device location check, without leaving the map.

## Delivered

1. App bar **Detect my city** action on the city map  
2. Successful detection saves the preferred city, reloads curated pickups, and reframes the map  
3. Shared snack copy with the Your city screen  

## Privacy

One-shot approximate location only; exact home addresses are never stored. Detection remains opt-in via the map action.

## Deferred

Automatic silent reframe when the device is far from the saved preferred city; in-map city search field.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_screen.dart lib/features/places/journey_map_points.dart lib/features/places/city_screen.dart
```
