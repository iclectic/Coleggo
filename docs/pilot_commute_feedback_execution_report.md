# Pilot post-trip commute feedback

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-commute-feedback-1a1a`  
**Roadmap item:** 246

## Goal

Let verified Circle members leave behavioural commute feedback about drivers and passengers after arrival at worksite, without marketplace star ratings that imply character or safety.

## Delivered

1. `JourneyFeedback` with preset `CommuteFeedbackTag` values  
2. `POST /journeys/:id/feedback` after worksite arrival, mutual for drivers and passengers  
3. Trip card `feedbackTargets`, `feedbackTagOptions`, and `canLeaveFeedback`  
4. Domain audit `journey_commute_feedback` and `commute-feedback:` rate limit  
5. Home trip-card feedback panel and reliability count of peer feedback received  

## Deferred

Star ratings, public reputation scores, and automated sentiment from free text.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='commuteFeedback|journeyTripCard|domainEventType|rateLimit.test'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
