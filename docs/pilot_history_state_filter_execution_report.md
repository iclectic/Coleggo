# Pilot journey history state filter

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-state-filter-1a1a`  
**Roadmap item:** 362

## Goal

Let colleagues filter completed and archived Circle journey history by state, without inventing live GPS.

## Delivered

1. `GET /journeys/recent` accepts `state=all|completed|archived`  
2. Flutter history list segmented All / Completed / Archived control  
3. Filter resets paging (offset / cursor) when changed  

## Deferred

Filter history by Circle. **Done** in item 363 (`docs/pilot_history_circle_filter_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='recentJourneys'
dart analyze lib/features/home/journey_history_list_screen.dart lib/data/models/recent_journey_page.dart
```
