# Pilot worksite public map coordinates

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-worksite-coords-1a1a`  
**Roadmap item:** 241

## Goal

Give shared worksites approximate public campus coordinates so destination and pickup-to-worksite directions open as map pins in Google Maps, UK-first, without an embedded live map SDK or home addresses.

## Delivered

1. `approxLatitude` / `approxLongitude` on worksites (migration + Prisma)  
2. Trip card exposes `worksiteApproxLatitude` / `worksiteApproxLongitude`  
3. Workplace catalogue responses include the public coords  
4. Flutter Maps helpers prefer worksite pins when present  
5. Seed and phase1 fixtures use Birmingham-area public campus pins  

## Deferred

Live map SDK, continuous GPS tracking, and non-UK workplace geocoding at scale.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|phase1.integration'
flutter test test/worksite_maps_test.dart test/commute_directions_test.dart
```
