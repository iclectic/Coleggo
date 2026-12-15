# Pilot bind Circle meeting point from the city-map landmark sheet

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-bind-meeting-1a1a`  
**Roadmap item:** 379

## Goal

Let Circle organisers set the agreed public meeting point from a curated landmark on the city map, so worldwide cities such as Berlin can bind pickups without typing private addresses.

## Delivered

1. Landmark sheet shows **Use as Circle meeting point** for Circles the user organises  
2. Active Circle is preferred when several organiser Circles exist  
3. Binding calls `updateCircleDetails` with catalogue id and landmark label  
4. Snackbar confirms the new meeting point  

## Privacy

Only curated public landmarks can be bound; home addresses are never suggested from the map.

## Deferred

Passenger-facing request to change the meeting point; map highlight of the newly bound landmark after save.

## Proof

```bash
flutter test test/landmark_detail_sheet_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/landmark_detail_sheet.dart lib/features/places/journey_map_screen.dart
```
