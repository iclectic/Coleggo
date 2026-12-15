# Pilot confirmed-travelling roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-confirmed-roster-1a1a`  
**Roadmap item:** 276

## Goal

Show first names of colleagues confirmed travelling for this journey, so drivers and members can see who is in for the commute without live GPS or surnames.

## Delivered

1. Trip card `confirmedMembers`, `confirmedLabel`, `confirmedByMe` alongside existing `confirmedCount`  
2. Summary copy includes a confirmed line  
3. Home next-journey card shows the named confirmed roster  

## Deferred

Automatic confirmation from calendar sync or workplace presence.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
