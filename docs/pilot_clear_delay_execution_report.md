# Pilot clear driver running-late estimate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-delay-1a1a`  
**Roadmap item:** 249

## Goal

Let verified drivers clear a previously marked running-late estimate once they are back on the Circle plan, without claiming live traffic ETA.

## Delivered

1. `POST /journeys/:id/clear-driver-delay`  
2. Trip card `canClearDriverDelayed`  
3. Domain audit `journey_driver_delay_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic delay clearance from live traffic or GPS.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
