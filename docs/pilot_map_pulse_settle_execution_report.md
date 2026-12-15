# Pilot settle city-map camera after meeting-pin pulse

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-pulse-settle-1a1a`  
**Roadmap item:** 383

## Goal

After a newly bound Circle meeting pin finishes its attention pulse, settle the city-map camera tightly on that curated public pickup.

## Delivered

1. Pulse completion (or immediate settle when reduced motion is on) re-centres the map on the bound landmark  
2. Settled zoom is slightly tighter than the initial focus zoom  
3. Shared camera zoom constants and pulse duration for tests  

## Privacy

Unchanged: only curated public landmarks are focused.

## Deferred

Detect preferred city from the city map screen itself; animate the settle with a map tween.

## Proof

```bash
flutter test test/journey_map_points_test.dart test/map_motion_prefs_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_screen.dart lib/features/places/journey_map_points.dart
```
