# Pilot per-row reconfirm for stale passenger readiness marks

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-readiness-reconfirm-rows-1a1a`  
**Roadmap item:** 327

## Goal

When more than one passenger readiness mark is active and may be out of date, let the viewer reconfirm each row separately instead of only the most advanced mark.

## Delivered

1. Trip card per-row flags: walking, waiting, spotted, boarded  
2. `POST /journeys/:id/refresh-readiness-signal` accepts optional `signalKey`  
3. Flutter confirm buttons next to each clearable stale readiness row  

## Deferred

One-tap reconfirm for stale driver or passenger delay marks. **Done** in item 328 (`docs/pilot_delay_reconfirm_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
