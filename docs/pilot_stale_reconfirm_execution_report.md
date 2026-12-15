# Pilot one-tap reconfirm for a stale progress mark

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-stale-reconfirm-1a1a`  
**Roadmap item:** 325

## Goal

Let a viewer confirm the current progress mark is still accurate by refreshing its timestamp in one tap, without clearing first and without inventing live GPS.

## Delivered

1. `POST /journeys/:id/refresh-progress-signal` re-stamps the active progress mark  
2. Domain event `journey_progress_signal_refreshed`  
3. Suggest copy mentions confirm-or-clear  
4. Flutter “Confirm still accurate” button when `suggestRefreshStaleSignal` is true  

## Deferred

Refresh for passenger readiness marks that are not the primary progress phase (walking / waiting / spotted / boarded). **Done** in item 326 (`docs/pilot_readiness_reconfirm_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
