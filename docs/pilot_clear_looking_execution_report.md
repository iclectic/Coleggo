# Pilot clear driver looking at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-looking-1a1a`  
**Roadmap item:** 264

## Goal

Let verified drivers clear a previous looking-for-passenger nudge at the agreed public pickup once they no longer need it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-looking-at-pickup` with driver/organiser gate  
2. Trip card `canClearDriverLooking` (hidden while last call is active)  
3. Domain audit `journey_driver_looking_pickup_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic looking clearance from live timers or GPS.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
