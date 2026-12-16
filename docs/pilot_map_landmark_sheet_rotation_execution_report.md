# Pilot restore remembered city-map camera rotation after a landmark detail sheet

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-sheet-rotation-1a1a`  
**Roadmap item:** 412

## Goal

When restoring the city-map camera after a curated landmark detail sheet, also restore the remembered map rotation so the view matches what travellers had before focusing the pickup.

## Delivered

1. `RememberedMapCamera` snapshot includes centre, zoom and rotation  
2. Closing the sheet with an empty filter restores all three via `moveAndRotate`  

## Privacy

Unchanged: local camera state only.

## Deferred

Persisting remembered camera across app restarts. Animating the restore **Done** in item 413.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
