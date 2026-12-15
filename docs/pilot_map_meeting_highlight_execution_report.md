# Pilot highlight bound Circle meeting point on the city map

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-map-meeting-highlight-1a1a`  
**Roadmap item:** 380

## Goal

After an organiser binds a curated landmark as the Circle meeting point, highlight that pin on the city map so colleagues can see the agreed public pickup immediately.

## Delivered

1. Active Circle meeting place resolves to a highlighted indigo hail pin  
2. Binding a landmark from the sheet re-centres the map on that pin and updates the highlight banner  
3. Highlighted place is excluded from the ordinary blue-grey landmark layer to avoid duplicates  
4. Chip shortcut jumps back to the Circle meeting point  

## Privacy

Only curated public landmarks are highlighted; home addresses are never shown.

## Deferred

Animated pulse on the newly bound pin; multi-Circle highlight switcher on the map.

## Proof

```bash
flutter test test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/journey_map_screen.dart lib/features/places/journey_map_points.dart
```
