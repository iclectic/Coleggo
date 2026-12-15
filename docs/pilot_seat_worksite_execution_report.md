# Pilot seat fill includes worksite arrivals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-seat-worksite-1a1a`  
**Roadmap item:** 284

## Goal

Extend trip card seat fill copy to include how many colleagues have marked arrival at worksite, without inventing live occupancy sensors.

## Delivered

1. `composeSeatFillLabel` accepts `passengerArrivedAtWorksiteCount`  
2. Fill copy appends "· N at worksite" when any passenger has marked arrival  
3. Trip card builder passes the worksite arrival count into seat fill  

## Deferred

Automatic occupancy sensing and marketplace capacity auctions.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
