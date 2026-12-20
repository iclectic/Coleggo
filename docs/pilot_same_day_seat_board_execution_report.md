# Pilot same-day seat board

**Date:** 20 December 2026
**Branch:** `cursor/same-day-seat-board-32d1`
**Roadmap item:** 429

## Goal

Let a verified colleague see today's rides to their shared worksite, including public pickup and seats still open, then open the Circle to request a seat.

## Delivered

1. `GET /journeys/seat-board` for verified members at the same worksite
2. Seat counts use Circle capacity. A member who is not travelling today frees a place. Finished or cancelled rides are hidden
3. Home entry and **Today's rides** screen
4. Local demo board built from Circles that run on the current weekday

## Privacy

The board shows Circle name, departure window, public pickup label, driver first name and seat counts. Exact home addresses are never included.

## Deferred

Return journeys home, and multi-stop pickup order.

## Proof

```bash
cd backend && npm test -- --testPathPattern='seatBoard'
cd .. && flutter test test/seat_board_test.dart
flutter analyze --no-pub --no-fatal-infos
```
