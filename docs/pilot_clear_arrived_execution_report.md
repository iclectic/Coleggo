# Pilot clear arrived at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-arrived-1a1a`  
**Roadmap item:** 272

## Goal

Let verified drivers clear a previous arrived-at-pickup signal before looking, last call or departure for worksite, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-arrive-at-pickup` with workplace verification gate  
2. Trip card `canClearDriverArrived`  
3. Domain audit `journey_driver_arrived_pickup_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS geofence exit.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
