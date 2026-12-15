# Pilot named pending-thanks roster

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-thanks-roster-1a1a`  
**Roadmap item:** 304

## Goal

After worksite arrival, name the eligible colleagues who have not thanked the driver yet, using first names only and without tips, payments, or live GPS.

## Delivered

1. Trip card `thanksPendingCount`, `thanksPendingMembers`, and `thanksPendingLabel`  
2. Summary copy includes the pending thanks roster  
3. Home next-journey card shows the named roster near the thank-you controls  

## Deferred

Automatic reminders when thanks stay pending after commute complete.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
