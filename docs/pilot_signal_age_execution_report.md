# Pilot relative ages on trip signals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-signal-age-1a1a`  
**Roadmap item:** 306

## Goal

Show relative ages for manual worksite-arrival and commute-complete signals on the trip card, without claiming live GPS freshness.

## Delivered

1. Shared `composeSignalAgeLabel` helper  
2. Trip card `driverArrivedAtWorksiteAgeLabel` and `journeyCompletedAgeLabel`  
3. Progress label and Flutter home board include the relative ages  

## Deferred

Relative ages for earlier pickup signals (en-route, arrived at pickup, underway).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
