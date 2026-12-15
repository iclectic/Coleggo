# Pilot relative ages on per-colleague feedback targets

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-target-age-1a1a`  
**Roadmap item:** 316

## Goal

Show relative ages on each colleague the viewer has already left commute feedback for, without claiming live GPS freshness.

## Delivered

1. Feedback targets carry `submittedAt` and `submittedAgeLabel`  
2. Journey route maps each submission timestamp onto the matching peer  
3. Flutter feedback panel lists each name with its age  

## Deferred

Stale-signal warnings when manual trip ages exceed a soft threshold.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|commuteFeedback'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
