# Pilot separate archive versus next-board hour presets

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-archive-presets-1a1a`  
**Roadmap item:** 346

## Goal

Let workplace organisers set archive eligibility hours separately from how long a completed commute stays on the next-journey board, without inventing live GPS.

## Delivered

1. `Workplace.completedJourneyArchiveWindowHours` with the same 2/4/6/8/12 presets, seeded from the next-board window  
2. Archive job, clear-complete refuse, and trip-card archive note use the archive preset  
3. Next-journey board selection keeps using `completedNextJourneyWindowHours`  
4. Organiser `PATCH /workplaces/me/archive-window` with rate limit and `workplace_archive_window_updated` audit  
5. Flutter invitation screen shows separate next-board and archive choice chips  

## Deferred

None for this slice.

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='nextJourney|archiveCompletedJourneys|domainEventType|rateLimit|workplaceAccess'
dart analyze lib/features/workplace/invitation_screen.dart lib/features/state/app_controller.dart
```
