# Pilot relative ages on passenger readiness signals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-passenger-signal-age-1a1a`  
**Roadmap item:** 309

## Goal

Show relative ages for the viewer's own walking, waiting, spotted-vehicle, and boarded pickup signals, without claiming live GPS freshness.

## Delivered

1. Trip card `walkingToPickupAgeLabel`, `waitingAtPickupAgeLabel`, `spottedVehicleAgeLabel`, and `boardedAgeLabel` from the viewer's attendance timestamps  
2. Journey route passes those timestamps into the trip card  
3. Flutter home board appends the ages on the viewer's readiness lines  

## Deferred

Relative ages for passenger worksite-arrival and delay signals. **Done** as item 310 (`docs/pilot_worksite_passenger_age_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
