# Pilot trip card progress phase

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-trip-progress-1a1a`  
**Roadmap item:** 237

## Goal

Show a clear commute progress stage on the trip card from the existing manual signals, so colleagues can see planned → pickup → underway → worksite without live GPS.

## Delivered

1. `progressPhase`, `progressLabel`, and `progressSteps` on the journey trip card  
2. Home next-journey card renders the ordered stage list with honest “manual stages” copy  
3. Unit and integration coverage for arrived-at-worksite phase  

## Deferred

Live map tracking, traffic ETA, and automatic geofenced stage changes.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|phase1.integration'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
