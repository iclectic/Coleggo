# Pilot clear ready for boarding

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-ready-board-1a1a`  
**Roadmap item:** 278

## Goal

Let verified drivers clear a previous ready-for-boarding signal at pickup once they no longer mean it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-ready-to-board` with driver/organiser gate  
2. Trip card `canClearDriverReadyToBoard` (hidden after worksite departure stages)  
3. Domain audit `journey_driver_ready_to_board_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live door sensors or GPS departure.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
