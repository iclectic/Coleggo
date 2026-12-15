# Pilot journey history date-range filter

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-date-range-1a1a`  
**Roadmap item:** 367

## Goal

Let colleagues narrow completed and archived journey history to a scheduled date range, without inventing live GPS.

## Delivered

1. `GET /journeys/recent` accepts optional `from` / `to` (`YYYY-MM-DD` or ISO) on `scheduledFor`  
2. Flutter history list date pickers with clear and last-used restore  
3. Empty-state copy that mentions the date range when set  

## Deferred

Server-side named saved searches beyond the local last-used prefs.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='recentJourneys'
dart analyze lib/data/models/recent_journey_page.dart lib/features/home/journey_history_list_screen.dart lib/data/services/journey_history_filter_prefs.dart
flutter test test/journey_history_filter_prefs_test.dart
```
