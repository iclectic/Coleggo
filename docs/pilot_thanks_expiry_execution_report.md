# Pilot thank-you working-day expiry

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-thanks-expiry-1a1a`  
**Roadmap item:** 341

## Goal

Clear passenger thank-you marks after the UTC working day so courtesy signals do not linger, without tips, payments, or live GPS.

## Delivered

1. Shared working-day expiry helpers reused by feedback and thank-you signals  
2. Trip card hides expired thank-you marks and restores thank CTA when still eligible  
3. Refresh refuses expired thank-you rows; purge job `POST /jobs/expire-thanks-signals` clears them with audit  
4. Trip card note that thank-you marks clear after the working day  
5. Flutter shows the working-day note beside clear thank-you  

## Deferred

Timed auto-archive of completed journeys after the working day. **Done** in item 342 (`docs/pilot_complete_archive_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='workingDayExpiry|expireThanksSignals|journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
