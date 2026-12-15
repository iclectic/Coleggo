# Pilot suggest clear when progress signal may be out of date

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-stale-refresh-nudge-1a1a`  
**Roadmap item:** 324

## Goal

When the primary trip progress mark may be out of date and the viewer can clear it, nudge them to clear the mark if it is no longer accurate, without inventing live GPS refresh.

## Delivered

1. Trip card `suggestRefreshStaleSignal` and `suggestRefreshStaleSignalLabel`  
2. Nudge only when `progressStaleHint` is set and the matching clear action is available  
3. Flutter home board shows the nudge under progress  

## Deferred

One-tap reconfirm that refreshes the same mark without clearing first.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
