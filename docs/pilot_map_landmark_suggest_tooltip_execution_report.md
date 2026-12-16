# Pilot show the full landmark label in a tooltip on shortened suggestion chips

**Date:** 16 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-tooltip-1a1a`  
**Roadmap item:** 405

## Goal

When a city-map landmark spelling suggestion chip is shortened, let travellers still read the full curated public pickup label via a tooltip.

## Delivered

1. `landmarkSuggestionTooltipLabel` returns the full label only when shortening changed the text  
2. Shortened suggestion chips wrap in a `Tooltip` with that full label  

## Privacy

Unchanged: display-only full curated labels already loaded for the city.

## Deferred

Long-press sheet with distance and bind actions; density-aware truncation.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
