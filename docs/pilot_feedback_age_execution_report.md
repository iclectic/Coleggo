# Pilot relative age on commute feedback submission

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-age-1a1a`  
**Roadmap item:** 315

## Goal

Show a relative age for the viewer's latest commute feedback submission on the trip card, without claiming live GPS freshness.

## Delivered

1. Trip card `feedbackSubmittedAgeLabel` from the viewer's latest `JourneyFeedback.createdAt`  
2. Journey route selects feedback `createdAt` and passes the latest timestamp  
3. Flutter home board notes when feedback was left  

## Deferred

Per-colleague feedback ages on each target row. **Done** as item 316 (`docs/pilot_feedback_target_age_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
