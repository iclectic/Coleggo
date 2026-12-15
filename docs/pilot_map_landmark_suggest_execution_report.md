# Pilot suggest curated landmark spellings when the filter misses

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-landmark-suggest-1a1a`  
**Roadmap item:** 400

## Goal

When a city-map landmark filter matches no public pickups, offer nearby curated spellings so travellers can recover from typos without clearing the search.

## Delivered

1. `suggestLandmarkSpellings` over curated labels and localities  
2. Quiet “Try …” chips that apply the suggested landmark as the filter  

## Privacy

Unchanged: suggestions use already-loaded curated public landmarks only.

## Deferred

Server-side fuzzy search; learning from accepted suggestions. Nearest-hit capping **Done** in item 401.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
