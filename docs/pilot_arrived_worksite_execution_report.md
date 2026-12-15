# Pilot arrived at worksite

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-arrived-worksite-1a1a`  
**Roadmap item:** 233

## Goal

Let the journey driver (or organiser) mark that the shared commute has arrived at worksite, so colleagues see destination arrival without live GPS.

## Delivered

1. `POST /journeys/:id/arrive-at-worksite` with verification and driver/organiser gate  
2. `driverArrivedAtWorksiteAt` on journey occurrences (backfills earlier pickup steps if skipped)  
3. Trip card fields `driverArrivedAtWorksite` and `canMarkArrivedAtWorksite`  
4. Member notification when arrival at worksite is marked  
5. Home next-journey card action for drivers  

## Deferred

Live map tracking, traffic ETA, and continuous location sharing.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
