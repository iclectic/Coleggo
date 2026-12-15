# Pilot clear mistaken commute feedback

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-feedback-1a1a`  
**Roadmap item:** 334

## Goal

Let a passenger clear mistaken peer commute feedback for one colleague after worksite arrival, without inventing live GPS or star ratings.

## Delivered

1. `POST /journeys/:id/clear-feedback` with required `aboutProfileId`  
2. Domain event `journey_commute_feedback_cleared` and shared `commute-feedback` rate limit  
3. Trip card `canClearFeedback` plus per-target `canClear`  
4. Stale-feedback reconfirm nudge mentions clear as the undo path  
5. Flutter clear button beside each clearable done feedback row  

## Deferred

Bulk clear-all feedback in one tap. **Done** in item 335 (`docs/pilot_clear_all_feedback_execution_report.md`). Timed auto-expiry after the working day. **Done** in item 340 (`docs/pilot_feedback_expiry_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
