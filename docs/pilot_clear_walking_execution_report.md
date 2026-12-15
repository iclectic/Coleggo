# Pilot clear on the way to pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-walking-1a1a`  
**Roadmap item:** 268

## Goal

Let verified passengers clear a previous on-the-way-to-pickup signal at the agreed public pickup once they no longer mean it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-walking-to-pickup` with workplace verification gate  
2. Trip card `canClearWalkingToPickup` (hidden after waiting, boarding or worksite arrival)  
3. Domain audit `journey_walking_to_pickup_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS proximity or step tracking.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
