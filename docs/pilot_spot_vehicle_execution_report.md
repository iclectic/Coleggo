# Pilot spotted vehicle at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-spot-vehicle-1a1a`  
**Roadmap item:** 266

## Goal

Let verified passengers mark that they can see the driver’s vehicle at the agreed public pickup, using Circle vehicle details for recognition without live GPS or camera scan.

## Delivered

1. `spottedVehicleAt` on attendances plus `journey_passenger_spotted_vehicle`  
2. `POST /journeys/:id/spotted-vehicle` with workplace verification gate  
3. Trip card spotted count, by-me, can-mark, named roster and label  
4. Home next-journey status and “I can see the vehicle” action  

## Deferred

Automatic vehicle recognition from camera or live GPS proximity.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
