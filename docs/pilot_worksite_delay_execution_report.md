# Pilot worksite-leg running-late estimate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-worksite-delay-1a1a`  
**Roadmap item:** 285

## Goal

Once the shared commute is underway, present the driver's manual running-late estimate as late to worksite rather than a generic pickup delay, without claiming live traffic ETA.

## Delivered

1. `composeDriverDelayLabel` accepts a worksite leg and returns worksite-specific copy  
2. Trip card `driverDelayLeg` (`pickup` | `worksite`) when a delay is active  
3. Notifications and home actions use worksite wording during the underway leg  

## Deferred

Live traffic ETA, automatic delay detection, and a separate worksite-delay storage column.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
