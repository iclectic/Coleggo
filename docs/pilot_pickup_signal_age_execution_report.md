# Pilot relative ages on pickup and underway signals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-pickup-signal-age-1a1a`  
**Roadmap item:** 307

## Goal

Extend relative ages to heading-to-pickup, arrived-at-pickup, and commute-underway signals, without claiming live GPS freshness.

## Delivered

1. Trip card `driverEnRouteAgeLabel`, `driverArrivedAtPickupAgeLabel`, and `driverUnderwayAgeLabel`  
2. Progress label uses the age for the active pickup or underway phase  
3. Flutter home fallback banners include the ages  

## Deferred

Relative ages for looking / last-call / ready-to-board pickup micro-signals. **Done** as item 308 (`docs/pilot_micro_signal_age_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
