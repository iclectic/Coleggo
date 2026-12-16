# Pilot clear city-map landmark filter when preferred city changes

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-filter-clear-city-1a1a`  
**Roadmap item:** 416

## Goal

When travellers change their preferred map city, clear that city's persisted landmark filter so the map opens without a leftover search from a previous visit.

## Delivered

1. `LandmarkFilterPrefs.clear` drops the filter for a city id  
2. `savePreferredCity` clears the newly preferred city's landmark filter alongside its camera  

## Privacy

Local device storage only; clearing reduces retained search text.

## Deferred

Snack confirmation when city-change clearing happens **Done** in item 417. Syncing filters across devices.

## Proof

```bash
flutter test test/landmark_filter_prefs_test.dart test/map_camera_prefs_test.dart
flutter analyze --no-pub --no-fatal-infos lib/data/services/landmark_filter_prefs.dart lib/features/state/app_controller.dart
```
