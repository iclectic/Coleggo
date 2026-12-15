# Pilot still-travelling-to-worksite roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-enroute-roster-1a1a`  
**Roadmap item:** 283

## Goal

Show first names of colleagues who have boarded and have not yet marked arrival at worksite, so drivers and members can see who is still travelling without live GPS or surnames.

## Delivered

1. Trip card `travellingToWorksiteMembers`, `travellingToWorksiteLabel`, count and by-me flags  
2. Summary copy includes a still-travelling line  
3. Home next-journey card shows the named travelling roster  

## Deferred

Automatic clearance from live GPS or worksite geofencing.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
