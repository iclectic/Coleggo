# Pilot meeting-place catalogue bind

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-meeting-place-bind-1a1a`  
**Roadmap item:** 228

## Goal

When an organiser picks a curated UK public landmark, persist its catalogue id and approximate public coordinates on the Circle and expose them on the journey trip card, ready for a future map pin without live GPS.

## Delivered

1. `meetingPlaceId` plus approximate latitude/longitude on Circles  
2. Circle `PATCH` accepts `meetingPlaceId` and resolves catalogue fields  
3. Trip card surfaces mapped landmark metadata and honest timing copy  
4. Flutter meeting-point editor binds catalogue selections  

## Deferred

Interactive map SDK, live driver ETA, and turn-by-turn tracking.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='meetingPlaces|journeyTripCard|phase2.integration'
```
