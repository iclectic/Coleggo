# Pilot suggest driver confirm worksite arrival

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-suggest-arrived-1a1a`  
**Roadmap item:** 288

## Goal

When every boarded colleague has marked arrival at worksite, prompt the driver to confirm arrival with clearer copy, without auto-marking or live GPS.

## Delivered

1. Trip card `suggestMarkArrivedAtWorksite` and `suggestMarkArrivedAtWorksiteLabel`  
2. Home next-journey card shows the prompt and a confirm CTA when suggested  
3. Suggestion only appears when the driver can still mark arrival  

## Deferred

Automatic driver arrival marking from passenger worksite signals. **Done** in item 359 (`docs/pilot_auto_worksite_arrive_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
