# Pilot completed next-journey window

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-window-1a1a`  
**Roadmap item:** 297

## Goal

Keep clear-complete available shortly after a commute is marked complete, then drop completed journeys from the next-journey board so they do not linger all day.

## Delivered

1. `driverMarkedCompleteAt` on journey occurrences  
2. Four-hour next-journey window for today's completed commutes  
3. Trip card `journeyCompletedAt` when complete  

## Deferred

Configurable window length per workplace.

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='nextJourney|journeyTripCard'
dart analyze lib/data/models/journey.dart
```
