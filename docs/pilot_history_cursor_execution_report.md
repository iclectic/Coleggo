# Pilot keyset cursor paging for journey history

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-cursor-1a1a`  
**Roadmap item:** 361

## Goal

Page completed and archived Circle journey history with stable keyset cursors so Load more stays consistent as newer trips land, without inventing live GPS.

## Delivered

1. `GET /journeys/recent` accepts `cursor` and returns `nextCursor`  
2. Prisma `cursor` / `skip: 1` keyset paging preferred over offset  
3. Offset / `nextOffset` kept for older clients  
4. Flutter history list Load more uses `nextCursor` when present  

## Deferred

State filters on the history list. **Done** in item 362 (`docs/pilot_history_state_filter_execution_report.md`). Circle filters. **Done** in item 363 (`docs/pilot_history_circle_filter_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='recentJourneys'
dart analyze lib/data/models/recent_journey_page.dart lib/features/home/journey_history_list_screen.dart lib/data/repositories/backend_journey_repository.dart lib/data/repositories/local_repositories.dart lib/features/state/app_controller.dart
```
