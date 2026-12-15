# Pilot driver running-late estimate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-driver-delayed-1a1a`  
**Roadmap item:** 245

## Goal

Let verified drivers declare a short running-late estimate in whole minutes so colleagues see the delay on the trip card without claiming live traffic ETA or GPS tracking.

## Delivered

1. `driverDelayedAt` and `driverDelayMinutes` on journey occurrences  
2. `POST /journeys/:id/driver-delayed` with presets 5, 10, 15, 20, 30  
3. Trip card fields `driverDelayed`, `driverDelayLabel`, and `canMarkDriverDelayed`  
4. Domain audit `journey_driver_delayed` and `driver-delayed:` rate limit  
5. Home next-journey delay presets for the driver or organiser  

## Deferred

Live traffic ETA, automatic delay detection, and continuous GPS tracking.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
