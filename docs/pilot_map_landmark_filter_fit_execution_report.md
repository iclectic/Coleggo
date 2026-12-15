# Pilot fit the city-map camera to filtered landmark results

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-fit-1a1a`  
**Roadmap item:** 396

## Goal

When travellers type a landmark filter on the city map, move the camera to the matching public pickup pins so results stay in view.

## Delivered

1. Pure helpers for when to fit and which filtered landmark points to use  
2. Debounced camera fit while typing or clearing the landmark filter  
3. Restored per-city filters also open onto matching landmarks  

## Privacy

Unchanged: camera moves only over already-loaded curated public landmarks.

## Deferred

Animated camera tweens; excluding distant outliers from multi-hit bounds.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
