# Pilot all boarded colleagues at worksite banner

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-all-worksite-1a1a`  
**Roadmap item:** 287

## Goal

Show a clear banner when every boarded colleague has marked arrival at worksite and the driver has not yet marked arrival, without live GPS.

## Delivered

1. Trip card `allBoardedArrivedAtWorksite` and `allBoardedArrivedAtWorksiteLabel`  
2. Timing note and summary copy when the banner is active  
3. Home next-journey card shows the banner  

## Deferred

Automatic driver arrival marking from passenger worksite signals. **Done** in item 359 (`docs/pilot_auto_worksite_arrive_execution_report.md`). Live GPS remains deferred.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
