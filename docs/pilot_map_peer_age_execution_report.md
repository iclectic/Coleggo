# Pilot show peer pin freshness age on the city map chips

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-peer-age-1a1a`  
**Roadmap item:** 387

## Goal

Show how fresh journey-only colleague location pins are on the city map chips and tooltips, so travellers can judge approximate peer pins at a glance.

## Delivered

1. `locationShareAgeLabel` / `peerMapPinChipLabel` helpers  
2. City map peer chips and pin tooltips include relative age (and stale when flagged)  

## Privacy

Unchanged: only journey-opt-in approximate pins; exact home addresses are never shown.

## Deferred

Auto-refresh of age labels on a timer while the map stays open.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
