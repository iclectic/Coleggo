# Pilot stale notes on passenger readiness roster rows

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-readiness-stale-ui-1a1a`  
**Roadmap item:** 322

## Goal

Show the existing MayBeStale warnings as separate notes under passenger readiness roster rows when the viewer’s own walking, waiting, spotted or boarded mark may be out of date.

## Delivered

1. Flutter home board shows a stale note under walking-to-pickup when `walkingToPickupMayBeStale`  
2. Same treatment for waiting-at-pickup, can-see-the-vehicle and boarded rows  

## Deferred

None for this slice.

## Proof

```bash
dart analyze lib/features/home/home_screen.dart
```
