# Pilot relative ages on pickup micro-signals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-micro-signal-age-1a1a`  
**Roadmap item:** 308

## Goal

Show relative ages for looking-for-passenger, last-call, and ready-for-boarding pickup micro-signals, without claiming live GPS freshness.

## Delivered

1. Trip card `driverLookingAgeLabel`, `driverLastCallAgeLabel`, and `driverReadyToBoardAgeLabel`  
2. Progress label prefers the active micro-signal age while the driver is at pickup  
3. Flutter home banners include the ages  

## Deferred

Relative ages for passenger readiness signals (walking, waiting, boarded, spotted). **Done** as item 309 (`docs/pilot_passenger_signal_age_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
