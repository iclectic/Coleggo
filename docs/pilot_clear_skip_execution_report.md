# Pilot clear cannot-make-this-pickup skip

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-skip-1a1a`  
**Roadmap item:** 256

## Goal

Let a colleague undo today’s cannot-make-this-pickup signal before worksite arrival, so plans can change without a new journey or live GPS.

## Delivered

1. `POST /journeys/:id/clear-skip-today` restores attendance to travelling  
2. Domain event `journey_passenger_skip_cleared` plus driver/organiser notify  
3. Trip card `canClearSkipToday`  
4. Flutter next-journey action “I can make this pickup again”  

## Deferred

Automatic no-show timers and organiser-forced attendance overrides.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
