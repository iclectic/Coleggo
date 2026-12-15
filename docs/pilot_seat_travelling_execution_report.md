# Pilot seat fill includes still travelling

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-seat-travelling-1a1a`  
**Roadmap item:** 286

## Goal

Extend trip card seat fill copy to include how many boarded colleagues are still travelling to worksite, without inventing live occupancy sensors.

## Delivered

1. `composeSeatFillLabel` accepts `travellingToWorksiteCount`  
2. Fill copy appends "· N still travelling" when any boarded colleague has not marked worksite arrival  
3. Trip card builder passes the travelling count into seat fill  

## Deferred

Automatic occupancy sensing and marketplace capacity auctions.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
