# Pilot database-backed journey history paging

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-history-db-page-1a1a`  
**Roadmap item:** 358

## Goal

Let colleagues page through completed and archived Circle journeys beyond the former 50-row in-memory fetch window, without inventing live GPS.

## Delivered

1. `GET /journeys/recent` applies Prisma `skip` / `take` at the database  
2. Removed the hard 50-row candidate fetch cap  
3. Stable tertiary `id` ordering for consistent pages  
4. `trimRecentJourneyOverfetch` helper for the take-plus-one page shape  

## Deferred

Keyset cursors (`cursor` / `nextCursor`). **Done** in item 361 (`docs/pilot_history_cursor_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='recentJourneys'
```
