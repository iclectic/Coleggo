# Pilot suggest mark commute underway

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-suggest-underway-1a1a`  
**Roadmap item:** 364

## Goal

When every travelling passenger has boarded, prompt the driver to mark the commute underway with clearer copy, without auto-marking or live GPS.

## Delivered

1. Helper `areAllTravellingPassengersBoarded` and trip card fields `allTravellingBoarded`, `allTravellingBoardedLabel`, `suggestMarkJourneyUnderway`, and `suggestMarkJourneyUnderwayLabel`  
2. Home next-journey card shows the boarded check banner and a confirm CTA when suggested  
3. Suggestion only appears when the driver can still mark underway  

## Deferred

Automatic driver underway marking from passenger boarded signals. **Done** in item 365 (`docs/pilot_auto_underway_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
