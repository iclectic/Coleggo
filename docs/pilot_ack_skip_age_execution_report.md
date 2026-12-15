# Pilot relative ages on pickup acknowledgement and skip

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-ack-skip-age-1a1a`  
**Roadmap item:** 312

## Goal

Show relative ages for the viewer's pickup acknowledgement and cannot-make-this-pickup skip, without claiming live GPS freshness.

## Delivered

1. Trip card `meetingPointAcknowledgedAgeLabel` from the viewer's acknowledgement timestamp  
2. Trip card `skippedTodayAgeLabel` from attendance update time while skipped  
3. Flutter home board appends the ages on acknowledgement and skip lines  

## Deferred

Dedicated `skippedAt` column instead of attendance `updatedAt` for skip age. **Done** as item 313 (`docs/pilot_skipped_at_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
