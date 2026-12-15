# Pilot one-tap reconfirm for a stale passenger readiness mark

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-readiness-reconfirm-1a1a`  
**Roadmap item:** 326

## Goal

Let a passenger confirm their active pickup readiness mark (walking, waiting, spotted, or boarded) is still accurate by refreshing its timestamp in one tap, without inventing live GPS.

## Delivered

1. Trip card `suggestRefreshStaleReadiness` and label when the top readiness mark may be out of date  
2. `POST /journeys/:id/refresh-readiness-signal` re-stamps boarded, spotted, waiting, or walking  
3. Domain event `journey_readiness_signal_refreshed`  
4. Rate-limit policy `refresh-readiness`  
5. Flutter “Confirm readiness still accurate” button  

## Deferred

Separate per-row reconfirm when several readiness marks are set at once (currently refreshes the most advanced mark only). **Done** in item 327 (`docs/pilot_readiness_reconfirm_rows_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
