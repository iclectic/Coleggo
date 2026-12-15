# Pilot named pending-feedback roster

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-roster-1a1a`  
**Roadmap item:** 292

## Goal

After worksite arrival, name the colleagues who still need your peer feedback on the trip card, using first names only and without star ratings or live GPS.

## Delivered

1. Trip card `feedbackPendingCount`, `feedbackPendingMembers`, and `feedbackPendingLabel`  
2. Summary copy includes the pending feedback roster  
3. Home next-journey card prefers the named roster above the feedback panel  

## Deferred

Automatic reminders when feedback stays pending after commute complete.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
