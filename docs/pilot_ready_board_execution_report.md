# Pilot driver ready for boarding

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-ready-board-1a1a`  
**Roadmap item:** 277

## Goal

Let verified drivers mark that they are ready for boarding at the agreed public pickup so colleagues know the vehicle is open, without live GPS.

## Delivered

1. `driverReadyToBoardAt` on journey occurrences  
2. `POST /journeys/:id/ready-to-board` with driver/organiser gate (backfills arrival if needed)  
3. Trip card fields `driverReadyToBoard` and `canMarkDriverReadyToBoard`  
4. Notifies members who have not boarded and have not skipped  
5. Home next-journey card status and action  

## Deferred

Automatic door-open detection and clear ready-for-boarding twin.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|efficiencyMetrics'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
