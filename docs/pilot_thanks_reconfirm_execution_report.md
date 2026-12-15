# Pilot one-tap reconfirm for a stale thank-you mark

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-thanks-reconfirm-1a1a`  
**Roadmap item:** 331

## Goal

Let a passenger confirm their thank-you to the driver is still accurate by refreshing its timestamp in one tap, without inventing live GPS or implying a tip.

## Delivered

1. Trip card `thankedDriverMayBeStale` and `suggestRefreshStaleThanks`  
2. `POST /journeys/:id/refresh-thanks-signal` re-stamps `thankedDriverAt`  
3. Domain event `journey_thanks_signal_refreshed` and rate-limit policy `refresh-thanks`  
4. Flutter confirm button beside clearable stale thank-you actions  

## Deferred

One-tap reconfirm for stale commute-feedback submission marks. **Done** in item 332 (`docs/pilot_feedback_reconfirm_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
