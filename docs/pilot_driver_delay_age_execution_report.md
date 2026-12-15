# Pilot relative age on driver running-late estimate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-driver-delay-age-1a1a`  
**Roadmap item:** 311

## Goal

Show a relative age for the driver's manual running-late estimate on the trip card, without claiming live traffic freshness.

## Delivered

1. Trip card `driverDelayedAgeLabel` from `driverDelayedAt`  
2. Flutter home board appends the age on the delay banner  

## Deferred

Relative ages for pickup acknowledgement and skip signals. **Done** as item 312 (`docs/pilot_ack_skip_age_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
