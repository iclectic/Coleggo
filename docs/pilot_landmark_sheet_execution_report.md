# Pilot landmark detail sheet from city-map pickup pins

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-landmark-sheet-1a1a`  
**Roadmap item:** 378

## Goal

Let members tap a curated public pickup on the city map and see a clear landmark sheet with open-in-Maps and copyable approximate coordinates, without exposing home addresses.

## Delivered

1. `LandmarkDetailSheet` bottom sheet for curated meeting places  
2. Tappable city-map landmark markers and chips open the sheet after centering the pin  
3. Actions: open in external Maps; copy approximate coordinates  
4. Privacy copy restates that exact home addresses are never shown  

## Privacy

Public landmarks and approximate coordinates only.

## Deferred

Bind Circle meeting point directly from the map sheet.

## Proof

```bash
flutter test test/landmark_detail_sheet_test.dart test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/landmark_detail_sheet.dart lib/features/places/journey_map_screen.dart
```
