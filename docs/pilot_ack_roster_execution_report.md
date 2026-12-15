# Pilot pickup-acknowledged roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-ack-roster-1a1a`  
**Roadmap item:** 265

## Goal

Show first names of colleagues who acknowledged the agreed public pickup, without live GPS or surnames.

## Delivered

1. Trip card `meetingPointAcknowledgedMembers` and `meetingPointAcknowledgedLabel`  
2. Summary copy includes an acknowledged line  
3. Home next-journey card prefers the named ack roster  

## Deferred

Automatic acknowledgment from proximity or GPS.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
