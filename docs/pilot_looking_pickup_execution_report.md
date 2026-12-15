# Pilot driver looking at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-looking-pickup-1a1a`  
**Roadmap item:** 253

## Goal

Let verified drivers mark that they are looking for a passenger at the agreed public pickup, so colleagues get a nudge without live GPS.

## Delivered

1. `driverLookingAtPickupAt` on journey occurrences  
2. `POST /journeys/:id/looking-at-pickup` with driver/organiser gate (backfills arrival if needed)  
3. Trip card fields `driverLookingAtPickup` and `canMarkDriverLooking`  
4. Notifies members who have not boarded and have not skipped  
5. Home next-journey card status and action  

## Deferred

Live map tracking, automatic proximity detection, and continuous location sharing.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
