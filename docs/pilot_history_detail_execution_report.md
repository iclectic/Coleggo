# Pilot tappable journey history detail

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-detail-1a1a`  
**Roadmap item:** 355

## Goal

Let colleagues open a completed or archived journey from the recent history list and review or share its trip summary, without inventing live GPS.

## Delivered

1. `GET /journeys/:id` for Circle members with full trip-card DTO  
2. `journeys-detail` per-user rate limit  
3. Flutter `/journeys/:journeyId` history detail screen with share and copy  
4. Home recent-journey rows navigate to the detail screen  

## Deferred

Paginated full history beyond the recent window. **Done** in item 357 (`docs/pilot_history_paging_execution_report.md`). Deep-linking notifications to `/journeys/:id` **Done** in item 356 (`docs/pilot_journey_deeplink_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='rateLimit.test'
dart analyze lib/features/home/journey_history_detail_screen.dart lib/features/home/home_screen.dart lib/app/router.dart lib/data/repositories/backend_journey_repository.dart lib/data/repositories/local_repositories.dart lib/data/repositories/repository_interfaces.dart
```
