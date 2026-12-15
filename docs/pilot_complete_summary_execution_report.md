# Pilot copy completed trip summary

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-summary-1a1a`  
**Roadmap item:** 294

## Goal

After a commute is marked complete, nudge colleagues to copy the trip summary, including an explicit complete status line, without claiming live traffic ETA.

## Delivered

1. Trip card `suggestCopyTripSummary` and `suggestCopyTripSummaryLabel` when complete  
2. Summary copy includes `Status: Commute marked complete`  
3. Home prompt and completed-specific copy button label  

## Deferred

Native share sheets and deep-link embeds.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
