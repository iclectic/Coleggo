# Pilot clear commute complete

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-complete-1a1a`  
**Roadmap item:** 293

## Goal

Let the driver (or Circle lead) clear a mistaken commute-complete mark and reopen today's journey as confirmed, without live GPS and without deleting peer feedback.

## Delivered

1. `POST /journeys/:id/clear-complete` with verification, shared rate limit, and audit `journey_completed_cleared`  
2. Journey state may move `completed` → `confirmed`  
3. Next-journey board keeps today's completed journeys so clear remains available  
4. Trip card `canClearJourneyComplete` and home clear CTA  

## Deferred

Timed auto-archive of completed journeys after the working day. **Done** in item 342 (`docs/pilot_complete_archive_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart lib/data/repositories/
```
