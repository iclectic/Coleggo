# Pilot bulk clear-all commute feedback

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-all-feedback-1a1a`  
**Roadmap item:** 335

## Goal

Let a passenger clear every peer commute feedback row they left for a journey in one tap, without inventing live GPS or star ratings.

## Delivered

1. `POST /journeys/:id/clear-feedback` omits `aboutProfileId` to clear all of the viewer’s rows  
2. Audit payload includes `aboutProfileIds`, `count`, and `bulk`  
3. Flutter “Clear all feedback” beside the trip-card feedback panel when `canClearFeedback`  

## Deferred

Timed auto-expiry of feedback after the working day.

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/data/repositories lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
