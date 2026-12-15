# Pilot passenger arrived-at-worksite signal

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-passenger-worksite-1a1a`  
**Roadmap item:** 280

## Goal

Let verified Circle members mark that they have arrived at worksite after the shared commute, so drivers and colleagues see who has arrived without live GPS.

## Delivered

1. `POST /journeys/:id/passenger-arrive-at-worksite` with verification and active-member gate  
2. `passengerArrivedAtWorksiteAt` on attendances  
3. Trip card fields `passengerArrivedAtWorksiteCount`, `passengerArrivedAtWorksiteByMe`, `canMarkPassengerArrivedAtWorksite`, named roster and label  
4. Driver/organiser notification when a colleague marks worksite arrival  
5. Home next-journey card action for members  

## Deferred

Live map tracking, geofenced worksite detection, and a clear twin for this passenger signal.

## Proof

```bash
cd backend && npx prisma migrate deploy && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart lib/data/repositories/
```
