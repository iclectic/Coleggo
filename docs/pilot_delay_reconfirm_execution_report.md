# Pilot one-tap reconfirm for a stale delay estimate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-delay-reconfirm-1a1a`  
**Roadmap item:** 328

## Goal

Let a driver or passenger confirm a manual delay estimate is still accurate by refreshing its timestamp in one tap, without changing the minute band or inventing live GPS.

## Delivered

1. Trip card `suggestRefreshStaleDriverDelayed` / `suggestRefreshStalePassengerDelayed`  
2. `POST /journeys/:id/refresh-delay-signal` with `role: driver | passenger`  
3. Domain event `journey_delay_signal_refreshed` and rate-limit policy `refresh-delay`  
4. Flutter confirm buttons beside clearable stale delay actions  

## Deferred

Suggest reconfirm for stale skip-today marks. **Done** in item 329 (`docs/pilot_skip_reconfirm_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
