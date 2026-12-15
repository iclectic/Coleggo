# Pilot recent completed and archived journey history

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journey-history-1a1a`  
**Roadmap item:** 354

## Goal

Let colleagues see a short list of recent completed and archived Circle journeys on the home board, without inventing live GPS or a full trip receipt archive.

## Delivered

1. `GET /journeys/recent` with newest-first completed/archived summaries  
2. `journeys-recent` per-user rate limit and facilitator snapshot entry  
3. Flutter sync into session-only `recentJourneys` and a home-board list  

## Deferred

Tappable history detail / re-open completed trip card. **Done** in item 355 (`docs/pilot_history_detail_execution_report.md`). Paginated full history beyond the recent window. **Done** in item 357 (`docs/pilot_history_paging_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='recentJourneys|rateLimit.test'
dart analyze lib/data/models/recent_journey.dart lib/data/models/app_state.dart lib/features/home/home_screen.dart lib/data/repositories/backend_journey_repository.dart lib/data/repositories/local_repositories.dart
```
