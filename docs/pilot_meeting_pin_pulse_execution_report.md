# Pilot animated pulse on newly bound city-map meeting pin

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-meeting-pin-pulse-1a1a`  
**Roadmap item:** 381

## Goal

When an organiser binds a curated landmark as the Circle meeting point, pulse that pin briefly so the newly agreed public pickup is easy to spot on the city map.

## Delivered

1. `PulsingMeetingPin` widget with a soft indigo scale/opacity pulse  
2. City map uses the pulsing pin for the highlighted Circle meeting point  
3. Binding a landmark starts a four-second pulse then settles to the static highlight  

## Privacy

Unchanged: only curated public landmarks are highlighted.

## Deferred

User preference to disable map motion; continuous pulse while the map stays open.

## Proof

```bash
flutter test test/pulsing_meeting_pin_test.dart test/journey_map_points_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/places/pulsing_meeting_pin.dart lib/features/places/journey_map_screen.dart
```
