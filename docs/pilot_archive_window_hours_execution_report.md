# Pilot archive uses workplace completed-window hours

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-archive-window-hours-1a1a`  
**Roadmap item:** 343

## Goal

Align completed-journey archive and clear-complete with the workplace completed-window hour presets already used for the next-journey board, without inventing live GPS.

## Delivered

1. Archive helpers based on workplace hour presets (`completedJourneyArchiveAt`)  
2. Soft clear-complete refuses marks past the workplace window  
3. Facilitator archive job uses each journey’s workplace hours  
4. Invitation copy notes that the window also controls archive  
5. Trip card note shows the hour count  

## Deferred

Separate organiser presets for archive versus next-board visibility. Still open; item 344 shipped delay working-day expiry instead (`docs/pilot_delay_expiry_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='nextJourney|archiveCompletedJourneys|journeyTripCard'
dart analyze lib/features/workplace/invitation_screen.dart lib/data/models/journey.dart lib/features/home/home_screen.dart
```
