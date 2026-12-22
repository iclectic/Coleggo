# Pilot multi-stop pickups

**Date:** 22 December 2026
**Branch:** `cursor/multi-stop-pickups-32d1`
**Roadmap item:** 431

## Goal

Let a driver collect colleagues at more than one public place, in order, and check that the Circle still fits its seats.

## Delivered

1. Circles store ordered public pickup stops
2. Members can choose their public stop
3. Organisers can add a public stop
4. Saving stops fails when active members exceed the seat count
5. Home-like labels are rejected

## Privacy

Stops are public place names only. Exact home addresses are rejected and never stored as pickups.

## Deferred

Live place search, and automatic route order.

## Proof

```bash
cd backend && npm test -- --testPathPattern='pickupStops|domainEventType'
cd .. && flutter test
flutter analyze --no-pub --no-fatal-infos
```
