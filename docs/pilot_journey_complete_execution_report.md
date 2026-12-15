# Pilot mark commute complete after worksite arrival

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journey-complete-1a1a`  
**Roadmap item:** 291

## Goal

Let the driver (or Circle lead) mark a commute complete after worksite arrival so the journey leaves the next-journey board, without live GPS and without undoing peer feedback.

## Delivered

1. `POST /journeys/:id/complete` with workplace verification, rate limit, and audit `journey_completed`  
2. Trip card `journeyCompleted`, `canMarkJourneyComplete`, and suggest copy  
3. Progress phase `completed` after arrived-at-worksite  
4. Home CTA to mark commute complete  
5. Circle notify when the commute is marked complete  

## Deferred

Reopening a completed commute (clear-complete twin).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart lib/data/repositories/
```
