# Pilot confirm landmark filter clear with a brief undo snackbar

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-undo-1a1a`  
**Roadmap item:** 399

## Goal

After travellers clear the city-map landmark filter, confirm the change and let them restore the previous query in one tap.

## Delivered

1. `landmarkFilterClearedSnackMessage` for the confirmation copy  
2. Snackbar with Undo that restores the previous filter, preference, and camera fit  

## Privacy

Unchanged: previous query stays on-device only for the snackbar lifetime.

## Deferred

Suggested spelling alternatives when the filter misses; longer retention of cleared queries.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
