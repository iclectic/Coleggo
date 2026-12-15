# Pilot driver arrived-at-pickup signal

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-driver-arrived-1a1a`  
**Roadmap item:** 230

## Goal

Let the journey driver (or organiser) mark arrival at the agreed public pickup, completing the manual on-the-way flow after heading-to-pickup, without live GPS.

## Delivered

1. `POST /journeys/:id/arrive-at-pickup` with verification and driver/organiser gate  
2. `driverArrivedAtPickupAt` on journey occurrences (also backfills heading-to-pickup if skipped)  
3. Trip card fields `driverArrivedAtPickup` and `canMarkDriverArrived`  
4. Member notification when the driver arrives  
5. Home next-journey card action for drivers  

## Deferred

Live map pins, traffic ETA, and continuous location sharing.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
