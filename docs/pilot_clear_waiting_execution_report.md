# Pilot clear waiting at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-waiting-1a1a`  
**Roadmap item:** 269

## Goal

Let verified passengers clear a previous waiting-at-pickup signal once they no longer mean it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-waiting-at-pickup` with workplace verification gate  
2. Trip card `canClearWaitingAtPickup` (hidden after boarding or worksite arrival)  
3. Domain audit `journey_waiting_at_pickup_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS geofence exit.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
