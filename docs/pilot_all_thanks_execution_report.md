# Pilot all eligible passengers thanked banner

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-all-thanks-1a1a`  
**Roadmap item:** 302

## Goal

Show a clear banner when every eligible colleague has thanked the driver after worksite arrival, without tips, payments, or live GPS.

## Delivered

1. Shared `areAllEligiblePassengersThanked` helper  
2. Trip card `allEligibleThanked` / `allEligibleThankedLabel` with timing note and summary copy  
3. Flutter home board banner for the all-thanked state  

## Deferred

Notify the driver when the last eligible passenger thanks. **Done** in item 303 (`docs/pilot_all_thanks_notify_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
