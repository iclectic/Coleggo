# Pilot clear spotted vehicle at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-spot-1a1a`  
**Roadmap item:** 267

## Goal

Let verified passengers clear a previous can-see-the-vehicle signal at the agreed public pickup once they no longer mean it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-spotted-vehicle` with workplace verification gate  
2. Trip card `canClearSpottedVehicle`  
3. Domain audit `journey_passenger_spotted_vehicle_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS or camera loss-of-sight.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
