# Pilot trip progress includes passenger worksite arrival

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-worksite-progress-1a1a`  
**Roadmap item:** 282

## Goal

Show a clear "colleagues arrived at worksite" stage on the trip card progress ladder once members mark worksite arrival, between commute underway and driver arrived, without live GPS.

## Delivered

1. `passengers_at_worksite` progress phase and step on the journey trip card  
2. Progress label and timing note when any colleague has marked worksite arrival  
3. Seven-step commute progress ladder including passenger worksite arrival  

## Deferred

Live geofenced worksite detection and automatic progress from continuous location.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
