# Pilot relative ages on passenger worksite and delay signals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-worksite-passenger-age-1a1a`  
**Roadmap item:** 310

## Goal

Show relative ages for the viewer's passenger arrived-at-worksite and late-to-pickup signals, without claiming live GPS or traffic freshness.

## Delivered

1. Trip card `passengerArrivedAtWorksiteAgeLabel` and `passengerDelayedAgeLabel`  
2. Progress label uses the viewer worksite age when colleagues are at worksite  
3. Journey route passes attendance timestamps; Flutter home board appends the ages  

## Deferred

Relative ages for driver running-late estimates. **Done** as item 311 (`docs/pilot_driver_delay_age_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
