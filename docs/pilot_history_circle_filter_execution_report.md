# Pilot journey history Circle filter

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-circle-filter-1a1a`  
**Roadmap item:** 363

## Goal

Let colleagues filter completed and archived journey history to one of their Circles, without inventing live GPS.

## Delivered

1. `GET /journeys/recent` accepts optional `circleId` for member Circles only  
2. Flutter history list Circle dropdown (All Circles or one Circle)  
3. Changing the Circle filter resets paging  

## Deferred

Combined saved filter presets beyond state + Circle. **Done** in item 366 (`docs/pilot_history_presets_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='recentJourneys'
dart analyze lib/features/home/journey_history_list_screen.dart lib/data/models/recent_journey_page.dart
```
