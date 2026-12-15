# Pilot cost-share nudge after passenger thanks

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-thanks-cost-share-1a1a`  
**Roadmap item:** 360

## Goal

After a passenger thanks the driver, softly remind them of the Circle’s optional colleague cost-share, without tips, fares, or a payment rail.

## Delivered

1. `composeThanksCostShareNudge` helper with honest outside-app disclaimer  
2. Trip card fields for the after-thanks cost-share prompt  
3. `POST /journeys/:id/thanks` returns the nudge payload  
4. Flutter trip-card copy after thank-you when a Circle cost-share exists  

## Deferred

In-app settlement or tip rails. Keyset history cursors **Done** in item 361 (`docs/pilot_history_cursor_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='costShareSuggestion|journeyTripCard.test'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
