# Pilot configurable completed next-journey window

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-window-hours-1a1a`  
**Roadmap item:** 339

## Goal

Let workplace organisers choose how long a completed commute stays on the next-journey board for clear-complete, using fixed hour presets, without inventing live GPS.

## Delivered

1. `Workplace.completedNextJourneyWindowHours` with default four hours and presets 2, 4, 6, 8, 12  
2. `GET /journeys/next` applies the caller's workplace window when selecting completed candidates  
3. Invitation and workplace reads expose the current window and presets  
4. Organiser `PATCH /me/completed-window` with rate limit and `workplace_completed_window_updated` audit  
5. Flutter invitation screen choice chips for organisers  

## Deferred

Timed expiry of submitted commute feedback tags. **Done** in item 340 (`docs/pilot_feedback_expiry_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='nextJourney|rateLimit|domainEventType'
dart analyze lib/features/workplace/invitation_screen.dart lib/features/state/app_controller.dart
```
