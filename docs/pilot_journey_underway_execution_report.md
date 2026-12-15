# Pilot journey underway to worksite

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journey-underway-1a1a`  
**Roadmap item:** 232

## Goal

Let the journey driver (or organiser) mark that the shared commute has left pickup and is underway to worksite, so colleagues see destination-bound status without live GPS.

## Delivered

1. `POST /journeys/:id/underway-to-worksite` with verification and driver/organiser gate  
2. `driverUnderwayToWorksiteAt` on journey occurrences (backfills pickup steps if skipped)  
3. Trip card fields `driverUnderwayToWorksite` and `canMarkJourneyUnderway`  
4. Member notification when the commute starts toward worksite  
5. Home next-journey card action for drivers  

## Deferred

Live map tracking, traffic ETA, and continuous location sharing.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
