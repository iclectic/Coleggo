# Pilot persist the last city-map landmark filter per preferred city

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-persist-1a1a`  
**Roadmap item:** 395

## Goal

Remember the last landmark filter used on the city map for each preferred world city, so returning travellers keep their pickup search context.

## Delivered

1. Device-local `LandmarkFilterPrefs` keyed by city id  
2. City map restores the saved filter on load and debounces saves while typing  
3. Clearing the filter removes that city’s saved query  

## Privacy

On-device preference only; no coordinates or personal addresses are stored.

## Deferred

Syncing filters to the server account; expiry of unused city filters.

## Proof

```bash
flutter test test/landmark_filter_prefs_test.dart test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/data/services/landmark_filter_prefs.dart lib/features/places/journey_map_screen.dart lib/features/state/providers.dart
```
