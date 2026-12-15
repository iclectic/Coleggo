# Pilot longer soft stale threshold for boarded and worksite arrivals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-stale-arrival-1a1a`  
**Roadmap item:** 319

## Goal

Give boarded and worksite-arrival marks a longer soft stale window than pickup micro-signals, since those marks stay meaningful for longer once the commute is underway.

## Delivered

1. `SIGNAL_STALE_ARRIVAL_MINUTES` (30) for boarded and worksite-arrival ages  
2. Micro (10), readiness (15) and default active (20) thresholds unchanged  

## Deferred

Surface a distinct “last refreshed” hint separate from the age label copy.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
