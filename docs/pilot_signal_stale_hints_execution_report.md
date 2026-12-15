# Pilot separate stale hints on individual trip signal ages

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-signal-stale-hints-1a1a`  
**Roadmap item:** 321

## Goal

Keep individual signal age labels as pure relative ages, and surface soft stale warnings through separate MayBeStale flags instead of baking the warning into the age copy.

## Delivered

1. Active trip signal ages no longer append `· may be out of date`  
2. Matching `*MayBeStale` booleans on the trip card for those active signals  
3. Flutter home board shows a separate stale note on key driver phase and delay rows  

## Deferred

Passenger readiness roster rows (walking / waiting / spotted / boarded) still need the same separate stale note treatment when the viewer’s own mark is stale.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
