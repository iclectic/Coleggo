# Pilot completed journey working-day archive

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-archive-1a1a`  
**Roadmap item:** 342

## Goal

Archive completed journeys after the UTC working day so clear-complete does not linger, without inventing live GPS.

## Delivered

1. Soft expiry: clear-complete is refused once the working day ends  
2. Facilitator job `POST /jobs/archive-completed-journeys` moves stale completed journeys to `archived` with audit  
3. Trip card note that completed journeys archive after the working day  
4. Flutter shows the working-day note beside clear commute complete  

## Deferred

Workplace-configurable archive hour presets beyond the shared UTC working-day boundary. **Done** in item 343 (`docs/pilot_archive_window_hours_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='archiveCompletedJourneys|journeyTripCard|domainEventType|workingDayExpiry'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
