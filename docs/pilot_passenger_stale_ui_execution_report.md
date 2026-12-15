# Pilot stale notes on passenger worksite and delay rows

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-passenger-stale-ui-1a1a`  
**Roadmap item:** 323

## Goal

Show existing MayBeStale warnings as separate notes on the passenger worksite-arrival roster row and passenger delay summary, without claiming live GPS or traffic ETA.

## Delivered

1. Flutter home board shows a stale note under passenger arrived-at-worksite when `passengerArrivedAtWorksiteMayBeStale`  
2. Passenger delay summary footer includes the soft stale hint when `passengerDelayedMayBeStale`  

## Deferred

None for this slice. Soft stale coverage for active trip signals is complete for the current home board rows.

## Proof

```bash
dart analyze lib/features/home/home_screen.dart
```
