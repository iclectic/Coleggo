# Pilot notify driver when all eligible passengers thanked

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-all-thanks-notify-1a1a`  
**Roadmap item:** 303

## Goal

When the last eligible colleague thanks the driver after worksite arrival, notify the driver and Circle leads, without tips, payments, or live GPS.

## Delivered

1. After `POST /journeys/:id/thanks`, detect `areAllEligiblePassengersThanked`  
2. Audit `journey_all_eligible_thanked` when the threshold is crossed  
3. Notify driver/organiser/backup with an all-thanked courtesy message  
4. Response flag `allEligibleThanked` on the thanks endpoint  

## Deferred

Push deep-link into the completed trip summary. **Done** in item 351 (`docs/pilot_complete_deeplink_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType'
```
