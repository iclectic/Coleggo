# Pilot open the landmark detail sheet after applying a spelling suggestion

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-sheet-1a1a`  
**Roadmap item:** 407

## Goal

When travellers accept a landmark spelling suggestion, open the curated pickup detail sheet so they can review or bind the meeting point without a second tap.

## Delivered

1. Applying a spelling suggestion opens the existing landmark detail sheet after focusing the camera  
2. `shouldOpenLandmarkSheetForSuggestion` documents the focus-place gate  

## Privacy

Unchanged: sheet shows already-loaded curated public landmark details only.

## Deferred

Optional skip of the sheet for power users; bind confirmation from the suggestion chip itself. Pausing filter fits under the sheet **Done** in item 408.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
