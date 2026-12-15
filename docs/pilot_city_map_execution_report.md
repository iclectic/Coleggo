# Pilot embedded interactive city map with journey peer pins

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-city-map-1a1a`  
**Roadmap item:** 373

## Goal

Let members open an in-app OpenStreetMap view framed on their preferred world city, with public pickup, worksite and journey-only approximate colleague pins, so the product works in Berlin, Lagos, Sydney and beyond without a maps API key.

## Delivered

1. `flutter_map` and `latlong2` dependencies for OpenStreetMap tiles  
2. `JourneyMapScreen` at `/map` (optional `journeyId` query) with city centre, device fix, pickup, worksite and peer markers  
3. Home city row, Colleague locations, Your city and Profile entry points into the city map  
4. OSM attribution and Android `INTERNET` permission for tiles  
5. Unit coverage for map point collection (`journey_map_points`)  

## Privacy

- Exact home addresses are never shown  
- Peer pins remain journey-only, opt-in and server-coarsened  
- Device location is one-shot when already permitted; the map still works from city framing alone  

## Deferred

Richer worldwide meeting-place coverage beyond the curated landmark catalogue.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos
```
