# Pilot clear passenger arrived-at-worksite

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-passenger-worksite-1a1a`  
**Roadmap item:** 281

## Goal

Let verified passengers clear a previous arrived-at-worksite signal once they no longer mean it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-passenger-arrive-at-worksite` with workplace verification gate  
2. Trip card `canClearPassengerArrivedAtWorksite`  
3. Domain audit `journey_passenger_arrived_worksite_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from geofencing or live GPS.

## Proof

```bash
cd backend && npx prisma migrate deploy && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart lib/data/repositories/
```
