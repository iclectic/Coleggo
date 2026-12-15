# Pilot multi-Circle next-journey chooser

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-next-chooser-1a1a`  
**Roadmap item:** 338

## Goal

When several Circles each have a simultaneous next journey, let the colleague choose which Circle board to follow, without inventing live GPS.

## Delivered

1. `GET /journeys/next` returns ordered `journeys` candidates across Circles  
2. Flutter loads the full candidate list and keeps `journey` as the preferred first item  
3. Home board shows Circle choice chips when more than one candidate Circle is present  
4. Sync prefers an active Circle that still has a next journey  

## Deferred

Configurable completed-window hours per workplace. **Done** in item 339 (`docs/pilot_complete_window_hours_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='nextJourney'
dart analyze lib/data/repositories/backend_journey_repository.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
