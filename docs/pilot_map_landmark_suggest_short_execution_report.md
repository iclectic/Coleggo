# Pilot shorten long landmark suggestion chip labels on the city map

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-short-1a1a`  
**Roadmap item:** 404

## Goal

Keep landmark spelling suggestion chips readable when curated public pickup labels are long, especially once distance is shown.

## Delivered

1. `shortenLandmarkSuggestionLabel` truncates at a word boundary with an ellipsis  
2. Suggestion chips use the shortened label while still applying the full curated label on tap  

## Privacy

Unchanged: display-only shortening of already-loaded curated labels.

## Deferred

Tooltip with the full label on long-press; density-aware max length.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
