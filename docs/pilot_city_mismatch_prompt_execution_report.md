# Pilot prompt when device location is far from the preferred city

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-city-mismatch-prompt-1a1a`  
**Roadmap item:** 385

## Goal

When a one-shot device fix looks much nearer another curated world city than the saved preferred city, offer a quiet prompt to switch the city map framing.

## Delivered

1. Haversine distance helper and 80 km mismatch threshold  
2. City map banner with **Switch to …** and **Keep** when the nearer curated city differs  
3. Session dismiss so Keep does not re-prompt until the suggested city changes  

## Privacy

Uses the same one-shot approximate device fix already loaded for the map pin. Exact home addresses are never stored.

## Deferred

Persisting dismiss across app restarts; prompting from Home before opening the map.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_points.dart lib/features/places/journey_map_screen.dart
```
