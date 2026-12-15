# Pilot awaiting-confirmation roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-unconfirmed-roster-1a1a`  
**Roadmap item:** 279

## Goal

Show first names of active Circle members who have not yet confirmed travelling (and have not skipped), so drivers can see who still needs to confirm without live GPS or surnames.

## Delivered

1. Trip card `awaitingConfirmationMembers`, `awaitingConfirmationLabel`, count and by-me flags  
2. Summary copy includes an awaiting-confirmation line  
3. Home next-journey card shows the named awaiting roster  

## Deferred

Automatic reminders keyed solely to this roster without organiser triggers.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
