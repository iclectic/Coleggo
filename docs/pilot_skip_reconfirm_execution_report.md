# Pilot one-tap reconfirm for a stale skip-today mark

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-skip-reconfirm-1a1a`  
**Roadmap item:** 329

## Goal

Let a passenger confirm they still cannot make this pickup by refreshing the skip timestamp in one tap, without inventing live GPS.

## Delivered

1. Trip card `skippedTodayMayBeStale` and `suggestRefreshStaleSkipToday`  
2. `POST /journeys/:id/refresh-skip-signal` re-stamps `skippedAt`  
3. Domain event `journey_skip_signal_refreshed` and rate-limit policy `refresh-skip`  
4. Flutter confirm button beside clearable stale skip actions  

## Deferred

One-tap reconfirm for stale meeting-point acknowledgement marks. **Done** in item 330 (`docs/pilot_ack_reconfirm_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
