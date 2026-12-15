# Pilot clear commute underway

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-underway-1a1a`  
**Roadmap item:** 273

## Goal

Let verified drivers clear a previous commute-underway signal before worksite arrival, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-underway-to-worksite` with workplace verification gate  
2. Trip card `canClearJourneyUnderway`  
3. Domain audit `journey_underway_to_worksite_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS route deviation.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
