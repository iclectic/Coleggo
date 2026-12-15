# Pilot distinct last-refreshed hint on trip progress

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-last-refreshed-1a1a`  
**Roadmap item:** 320

## Goal

Surface a distinct last-refreshed line and soft stale hint on the primary trip progress signal, separate from age label copy, without claiming live GPS freshness.

## Delivered

1. `composeSignalLastRefreshedLabel` and `composeSignalStaleHint` helpers  
2. Trip card `lastRefreshedLabel` and `progressStaleHint` for the primary progress signal  
3. Progress label keeps a pure relative age (stale hint is no longer baked into that line)  
4. Flutter home board shows last refreshed and stale hint under progress  

## Deferred

Split baked stale suffixes off individual signal age rows into the same separate hint fields.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
