# Pilot per-target reconfirm for stale commute feedback

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-target-reconfirm-1a1a`  
**Roadmap item:** 333

## Goal

When several colleague feedback rows are stale, let the passenger reconfirm each one separately without inventing live GPS.

## Delivered

1. Trip-card feedback targets expose `submittedMayBeStale` and `suggestRefreshStale`
2. Aggregate `suggestRefreshStaleFeedback` also fires when any target row is stale
3. `POST /journeys/:id/refresh-feedback-signal` accepts optional `aboutProfileId`
4. Flutter per-colleague "Confirm still accurate for {name}" beside stale done rows
5. Aggregate "Confirm all feedback still accurate" remains for a full refresh

## Deferred

Clear mistaken peer commute feedback for one colleague. **Done** in item 334 (`docs/pilot_clear_feedback_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
