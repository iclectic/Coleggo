# Pilot auto-mark worksite arrival from boarded signals

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-auto-worksite-arrive-1a1a`  
**Roadmap item:** 359

## Goal

When every boarded colleague has marked arrival at worksite, mark the driver’s worksite arrival automatically from those manual signals, without inventing live GPS.

## Delivered

1. `tryAutoArriveAtWorksite` helper after all boarded passengers arrive  
2. Hooked from `POST /journeys/:id/passenger-arrive-at-worksite`  
3. `journey_arrived_at_worksite` audit carries `autoArrived` / `all_boarded_arrived_worksite`  
4. Circle-wide notify when arrival is auto-marked; keep the confirm nudge only when auto-mark cannot run  

## Deferred

Live GPS / geofenced worksite detection. Soft auto-complete still requires thanks and peer feedback as before.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='autoArriveAtWorksite'
```
