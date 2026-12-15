# Pilot clear heading to pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-enroute-1a1a`  
**Roadmap item:** 271

## Goal

Let verified drivers clear a previous heading-to-pickup signal before arrival or later pickup stages, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-depart-for-pickup` with workplace verification gate  
2. Trip card `canClearDriverEnRoute`  
3. Domain audit `journey_driver_enroute_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS or traffic ETA.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
