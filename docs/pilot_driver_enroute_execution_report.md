# Pilot driver heading-to-pickup signal

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-driver-enroute-1a1a`  
**Roadmap item:** 229

## Goal

Let the journey driver (or organiser) mark that they are heading to the agreed public pickup, so colleagues see an Uber-like “on the way” status without live GPS tracking.

## Delivered

1. `POST /journeys/:id/depart-for-pickup` with verification and driver/organiser gate  
2. `driverDepartedForPickupAt` on journey occurrences  
3. Trip card fields `driverEnRouteToPickup` and `canMarkDriverEnRoute`  
4. Member notification when the driver signals  
5. Home next-journey card action for drivers  

## Deferred

Live map pins, traffic ETA, and continuous location sharing.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|phase1.integration'
```
