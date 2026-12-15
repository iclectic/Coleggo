# Pilot densified pickup pins on the embedded city map

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-pickups-1a1a`  
**Roadmap item:** 377

## Goal

Show curated public pickup landmarks for the preferred world city on the in-app OpenStreetMap view, so members in Berlin and peer cities can see densified neighbourhood and transit pins alongside journey peer locations.

## Delivered

1. City map loads densified curated meeting places for the preferred city  
2. Blue-grey landmark markers and jump chips for each public pickup  
3. Agreed journey pickup stays highlighted separately; catalogue duplicates are filtered out  
4. Camera fit includes curated landmarks with peers, worksite and device fix  

## Privacy

- Public landmarks only; exact home addresses are never shown  
- Peer pins remain journey-only and opt-in  

## Deferred

Tappable landmark detail sheet and offline tile caching.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_screen.dart lib/features/places/journey_map_points.dart
```
