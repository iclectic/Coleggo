# Pilot paginated journey history

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-paging-1a1a`  
**Roadmap item:** 357

## Goal

Let colleagues page through completed and archived Circle journeys beyond the short home preview, without inventing live GPS.

## Delivered

1. `GET /journeys/recent` supports `offset` and returns `hasMore` / `nextOffset`  
2. Flutter `/journeys/history` list with Load more  
3. Home board See all link into the paginated history screen  

## Deferred

Server-side database paging beyond the in-memory fetch window. **Done** in item 358 (`docs/pilot_history_db_page_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='recentJourneys'
dart analyze lib/features/home/journey_history_list_screen.dart lib/features/home/home_screen.dart lib/app/router.dart lib/data/models/recent_journey_page.dart lib/data/repositories/backend_journey_repository.dart lib/data/repositories/local_repositories.dart
```
