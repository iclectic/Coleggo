# Pilot prefer active next journey over completed

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-next-prefer-active-1a1a`  
**Roadmap item:** 296

## Goal

Keep today's completed journeys available for clear-complete without blocking an upcoming active commute on the next-journey board.

## Delivered

1. `preferActiveNextJourney` helper with unit coverage  
2. `GET /journeys/next` loads active journeys first, then falls back to today's completed  

## Deferred

Multi-circle next-journey selection. **Done** in item 337 (`docs/pilot_multi_circle_next_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='nextJourney'
```
