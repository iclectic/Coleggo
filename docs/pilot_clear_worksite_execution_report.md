# Pilot clear arrived at worksite

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-worksite-1a1a`  
**Roadmap item:** 274

## Goal

Let verified drivers clear a previous arrived-at-worksite signal once they no longer mean it, without live GPS. Existing commute feedback rows are left in place.

## Delivered

1. `POST /journeys/:id/clear-arrive-at-worksite` with workplace verification gate  
2. Trip card `canClearArrivedAtWorksite`  
3. Domain audit `journey_arrived_at_worksite_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS geofence exit, and cascading delete of feedback.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
