# Pilot delay mark working-day expiry

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-delay-expiry-1a1a`  
**Roadmap item:** 344

## Goal

Clear driver and passenger delay marks after the UTC working day so manual late estimates do not linger, without live traffic ETA or GPS.

## Delivered

1. Trip card hides expired delay marks and restores mark CTAs when still eligible  
2. Refresh refuses expired delay rows  
3. Facilitator job `POST /jobs/expire-delay-signals` clears stale driver and passenger delays with audit  
4. Trip card note that delay marks clear after the working day  
5. Flutter shows the working-day note on the home trip card  

## Deferred

Separate organiser presets for archive versus next-board visibility. **Done** in item 346 (`docs/pilot_archive_presets_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='expireDelaySignals|journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
