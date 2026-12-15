# Pilot still-expected roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-expected-roster-1a1a`  
**Roadmap item:** 262

## Goal

Show first names of colleagues who confirmed travelling and have not boarded yet, so drivers and members can see who is still expected at pickup without live GPS or surnames.

## Delivered

1. Trip card `expectedAtPickupMembers`, `expectedAtPickupLabel`, count and by-me flags  
2. Summary copy includes a still-expected line  
3. Home next-journey card shows the named still-expected roster  

## Deferred

Automatic expected clearance from live GPS or proximity.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
