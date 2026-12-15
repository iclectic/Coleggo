# Pilot show and change submitted commute feedback tags

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-tags-1a1a`  
**Roadmap item:** 336

## Goal

Let passengers see the behavioural tags they left for each colleague and change those tags before the commute is marked complete, without inventing live GPS or star ratings.

## Delivered

1. Feedback targets expose `tags` / `tagLabels` plus `canChangeTags`  
2. Trip card `canChangeFeedback` when any submitted row can be edited  
3. Journey feedback queries include `updatedAt` and `tags`  
4. Flutter shows tag labels on done rows and a “Change tags” control that reuses the existing submit/update path  

## Deferred

Timed auto-expiry of feedback after the working day. **Done** in item 340 (`docs/pilot_feedback_expiry_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='commuteFeedback|journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
