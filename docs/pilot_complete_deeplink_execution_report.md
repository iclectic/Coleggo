# Pilot completed-trip notification deep-link

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-deeplink-1a1a`  
**Roadmap item:** 351

## Goal

Open the home trip board from complete and all-thanks notifications, and embed the same in-app route in the completed trip summary copy, without inventing live GPS or payment deep-links.

## Delivered

1. `Notification.contextRoute` column plus Prisma mapping  
2. `COMPLETED_TRIP_CONTEXT_ROUTE` (`/home`) on complete, all-thanks, and auto-complete notifies  
3. Push payload and Flutter notification sync pass `contextRoute` through  
4. Completed trip `summaryCopy` includes `Open in Coleggo: /home`  

## Deferred

Native share sheets for the completed trip summary. **Done** in item 352 (`docs/pilot_complete_share_execution_report.md`). Journey-specific `/journeys/:id` deep-links **Done** in item 356 (`docs/pilot_journey_deeplink_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='autoCompleteSettledJourney|journeyTripCard'
```
