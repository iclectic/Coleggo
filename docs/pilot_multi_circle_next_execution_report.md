# Pilot multi-Circle next-journey selection

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-multi-circle-next-1a1a`  
**Roadmap item:** 337

## Goal

When a colleague belongs to more than one active Circle, choose the earliest next journey across those Circles instead of only the first membership row, without inventing live GPS.

## Delivered

1. `pickEarliestActiveNextJourney` and `pickEarliestCompletedNextJourney` helpers  
2. `GET /journeys/next` considers every non-paused Circle membership  
3. Response includes `circleCount` for diagnostics while keeping the journey payload shape  

## Deferred

A chooser UI when several Circles have simultaneous next journeys. **Done** in item 338 (`docs/pilot_next_chooser_execution_report.md`). Configurable completed-window hours per workplace. **Done** in item 339 (`docs/pilot_complete_window_hours_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='nextJourney'
```
