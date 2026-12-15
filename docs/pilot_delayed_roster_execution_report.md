# Pilot late-to-pickup roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-delayed-roster-1a1a`  
**Roadmap item:** 263

## Goal

Show first names and minute estimates for colleagues who marked late to the agreed public pickup, without live traffic ETA or surnames.

## Delivered

1. Trip card `passengerDelayedMembers` with given name and delay minutes  
2. Named `passengerDelaySummaryLabel` such as `Alex (~10 min) and Jordan (~5 min) are running late to pickup`  
3. Summary copy includes a late-to-pickup line  
4. Home next-journey card already surfaces the summary label  

## Deferred

Automatic late estimates from live traffic or GPS.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
