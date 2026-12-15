# Pilot relative age on passenger thank-you

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-thanks-age-1a1a`  
**Roadmap item:** 314

## Goal

Show a relative age for the viewer's thank-you to the driver after worksite arrival, without claiming live GPS freshness.

## Delivered

1. Trip card `thankedDriverAgeLabel` from the viewer's `thankedDriverAt`  
2. Journey route passes that timestamp into the trip card  
3. Flutter home board appends the age on the thanks line  

## Deferred

Relative ages for commute feedback submissions. **Done** as item 315 (`docs/pilot_feedback_age_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
