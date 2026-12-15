# Pilot journey trip card (vehicle, pickup, planned times)

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-trip-card-1a1a`  
**Roadmap item:** 225

## Goal

Give colleagues an Uber-like trip summary without live GPS: agreed pickup label, driver vehicle summary, departure window and planned worksite arrival from the Circle timetable.

## Delivered

1. `tripCard` on `GET /journeys/next` with meeting point, vehicle, driver name, worksite and planned minutes  
2. Honest timing note that these are plan times, not live traffic ETA  
3. Home next-journey card shows pickup, vehicle and planned arrival  
4. Phase 1 coverage  

## Deferred

Live map tiles, traffic ETA and GPS share sessions (need a map provider and consent design; UK-first later).

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|phase1.integration'
```
