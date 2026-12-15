# Pilot cap landmark spelling suggestions to the nearest curated hits

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-near-1a1a`  
**Roadmap item:** 401

## Goal

When several curated landmarks look like a typo for the city-map filter, prefer the ones nearest the preferred city so travellers are not offered distant lookalikes.

## Delivered

1. `suggestLandmarkSpellings` ranks by edit distance, then haversine distance to the preferred city  
2. Candidates beyond a 40 km radius are dropped  
3. City map passes the preferred city centre into suggestions  

## Privacy

Unchanged: uses already-loaded curated public landmark coordinates.

## Deferred

Device-relative ranking when GPS is available; tunable radius per city density.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
