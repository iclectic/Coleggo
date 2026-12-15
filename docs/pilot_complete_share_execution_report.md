# Pilot completed-trip native share sheet

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-share-1a1a`  
**Roadmap item:** 352

## Goal

Let colleagues open the platform share sheet for a completed trip summary, while keeping clipboard copy as a fallback, without claiming live traffic ETA.

## Delivered

1. `share_plus` dependency and `shareTripSummary` helper  
2. Home board "Share completed trip summary" action when the commute is complete  
3. Prompt copy updated to favour share over clipboard-only  
4. Clipboard copy retained beside share for completed trips  

## Deferred

Live map snapshot embeds in shared summaries. Static Maps links **Done** in item 353 (`docs/pilot_summary_maps_execution_report.md`); rendered image embeds remain deferred.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
flutter test test/core/share_trip_summary_test.dart
dart analyze lib/core/utils/share_trip_summary.dart lib/features/home/home_screen.dart
```
