# Pilot auto-mark commute underway from boarded signals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-auto-underway-1a1a`  
**Roadmap item:** 365

## Goal

When every travelling passenger has boarded, mark the driver’s commute underway automatically from those manual signals, without inventing live GPS.

## Delivered

1. `tryAutoMarkJourneyUnderway` helper after all travelling passengers board  
2. Hooked from `POST /journeys/:id/boarded`  
3. `journey_underway_to_worksite` audit carries `autoUnderway` / `all_travelling_boarded`  
4. Circle-wide notify when underway is auto-marked; keep the confirm nudge only when auto-mark cannot run  

## Deferred

Live GPS / geofenced departure detection.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='autoMarkJourneyUnderway|journeyTripCard'
```
