# Pilot return ride home

**Date:** 20 December 2026
**Branch:** `cursor/return-ride-home-32d1`
**Roadmap item:** 430

## Goal

Plan the ride home from the shared worksite as well as the inbound commute. A Circle can set an optional ride-home window. Drop-off stays at the public meeting point.

## Delivered

1. Circles store an optional `returnDepartureWindow`
2. Journey generation creates a returning occurrence for each commuting day
3. A ride home that starts earlier than the inbound departure is scheduled the next morning, for night shifts
4. Today's rides lists both the inbound commute and the ride home
5. Organisers can set or clear the ride-home window from Circle details

## Privacy

The ride home uses the same public meeting point as the inbound commute. Exact home addresses are never stored as drop-offs.

## Deferred

Multi-stop pickup order.

## Proof

```bash
cd backend && npm test -- --testPathPattern='generateJourneys|seatBoard'
cd .. && flutter test test/seat_board_test.dart
flutter analyze --no-pub --no-fatal-infos
```
