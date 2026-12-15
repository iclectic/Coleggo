# Pilot notify driver when all boarded at worksite

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-all-worksite-notify-1a1a`  
**Roadmap item:** 289

## Goal

When the last boarded colleague marks arrival at worksite, notify the driver (and backup leads) with an action-required prompt to confirm worksite arrival, without auto-marking or live GPS.

## Delivered

1. Shared `areAllBoardedArrivedAtWorksite` helper for boarded attendance rows  
2. After passenger worksite mark, audit `journey_all_boarded_arrived_worksite` when every boarded traveller has marked  
3. Action-required notification to driver/organiser/backup when that threshold is crossed  
4. Response flag `allBoardedArrivedAtWorksite` on the mark endpoint  

## Deferred

Automatic driver arrival marking from passenger worksite signals. **Done** in item 359 (`docs/pilot_auto_worksite_arrive_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType'
```
