# Pilot clear the landmark filter from the empty-state chip

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-filter-clear-1a1a`  
**Roadmap item:** 398

## Goal

Let travellers clear a misspelt or empty landmark filter in one tap from the quiet empty-state chip on the city map.

## Delivered

1. Empty-state chip label includes a clear affordance  
2. Tapping the chip clears the filter, persists the empty query, and restores the overview camera  

## Privacy

Unchanged: local filter preference only.

## Deferred

Undo toast after clear; suggested spelling alternatives.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
