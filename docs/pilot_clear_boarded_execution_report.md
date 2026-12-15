# Pilot clear boarded

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-boarded-1a1a`  
**Roadmap item:** 270

## Goal

Let verified passengers clear a previous boarded signal before worksite arrival once they no longer mean it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-boarded` with workplace verification gate  
2. Trip card `canClearBoarded`  
3. Domain audit `journey_passenger_boarded_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from seat sensors or live GPS.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
