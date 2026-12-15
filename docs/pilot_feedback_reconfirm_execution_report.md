# Pilot one-tap reconfirm for stale commute feedback

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-reconfirm-1a1a`  
**Roadmap item:** 332

## Goal

Let a passenger confirm their commute feedback is still accurate by refreshing its timestamps in one tap, without inventing live GPS.

## Delivered

1. Trip card `feedbackSubmittedMayBeStale` and `suggestRefreshStaleFeedback`  
2. Feedback ages now use `updatedAt` so reconfirm and tag edits refresh the age  
3. `POST /journeys/:id/refresh-feedback-signal` re-stamps the viewer’s feedback rows  
4. Domain event `journey_feedback_signal_refreshed` and rate-limit policy `refresh-feedback`  
5. Flutter confirm button beside stale submitted feedback  

## Deferred

Per-target feedback reconfirm when several colleague feedback rows are stale. **Done** in item 333 (`docs/pilot_feedback_target_reconfirm_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
