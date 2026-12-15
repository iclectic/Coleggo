# Pilot driver last call at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-last-call-1a1a`  
**Roadmap item:** 260

## Goal

Let verified drivers give a last-call nudge at the agreed public pickup so colleagues who have not boarded know to join now, without live GPS.

## Delivered

1. `driverLastCallAt` on journey occurrences  
2. `POST /journeys/:id/last-call-pickup` with driver/organiser gate (backfills looking/arrival if needed)  
3. Trip card fields `driverLastCall` and `canMarkDriverLastCall`  
4. Notifies members who have not boarded and have not skipped  
5. Home next-journey card status and action  

## Deferred

Automatic countdown timers and proximity-based last call.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
