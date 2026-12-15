# Pilot skip-today working-day expiry

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-skip-expiry-1a1a`  
**Roadmap item:** 345

## Goal

Clear skip-today marks after the UTC working day so cannot-make-pickup signals do not linger, without inventing live GPS.

## Delivered

1. Trip card hides expired skip marks from the roster and restores clear CTA until the purge job runs  
2. Refresh refuses expired skip rows  
3. Facilitator job `POST /jobs/expire-skip-signals` restores attendance to unsure with audit  
4. Trip card note that skip-today marks clear after the working day  
5. Flutter shows the working-day note on the home trip card  

## Deferred

Separate organiser presets for archive versus next-board visibility. **Done** in item 346 (`docs/pilot_archive_presets_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='expireSkipSignals|journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
