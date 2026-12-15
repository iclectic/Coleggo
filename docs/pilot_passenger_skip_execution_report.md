# Pilot passenger skip today

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-passenger-skip-1a1a`  
**Roadmap item:** 252

## Goal

Let verified Circle members mark that they cannot make today's agreed pickup from the next-journey card, so drivers see seat changes without live GPS or a full journey cancel.

## Delivered

1. `POST /journeys/:id/skip-today` sets attendance to `notTravelling`  
2. Clears walking, waiting and late-to-pickup signals when skipping  
3. Trip card fields `skippedTodayCount`, `skippedTodayByMe`, and `canSkipToday`  
4. Driver/organiser notification when a colleague skips  
5. Home next-journey card action for members  

## Deferred

Partial seat reassignment workflows, automatic backup nomination on skip, and live map tracking.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|phase1.integration'
```
