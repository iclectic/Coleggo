# Pilot journey-specific completed-trip deep-links

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journey-deeplink-1a1a`  
**Roadmap item:** 356

## Goal

Point complete, all-thanks, and auto-complete notifications (and completed trip summary copy) at `/journeys/:id` so colleagues open the history detail for that commute, without inventing live GPS.

## Delivered

1. `completedTripContextRoute(journeyId)` helper  
2. Notify paths use `/journeys/:id`  
3. Completed trip `summaryCopy` Open-in-Coleggo line uses the same route  

## Deferred

Paginated full history beyond the recent window. **Done** in item 357 (`docs/pilot_history_paging_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='tripDeepLink|autoCompleteSettledJourney|journeyTripCard'
```
