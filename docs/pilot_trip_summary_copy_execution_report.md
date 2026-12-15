# Pilot copyable trip summary

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-trip-summary-copy-1a1a`  
**Roadmap item:** 248

## Goal

Let colleagues copy a plain-text journey summary (pickup, planned times, vehicle, seat fill) to share outside the app without claiming live traffic ETA.

## Delivered

1. `summaryCopy` on the journey trip card  
2. Server composition helper with honest timetable disclaimer  
3. Home next-journey clipboard action  

## Deferred

Native share sheets **Done** in item 352 (`docs/pilot_complete_share_execution_report.md`). Static Maps links in summaries **Done** in item 353 (`docs/pilot_summary_maps_execution_report.md`). Rendered map image embeds remain deferred.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
