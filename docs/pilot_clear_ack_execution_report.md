# Pilot clear pickup acknowledgement

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-ack-1a1a`  
**Roadmap item:** 275

## Goal

Let verified passengers clear a previous pickup acknowledgement before later passenger signals, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-acknowledge-meeting-point` with workplace verification gate  
2. Trip card `canClearMeetingPointAcknowledged` (hidden after walking, waiting, boarded, spotted, delayed or worksite arrival)  
3. Domain audit `journey_meeting_point_ack_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic clearance from live GPS proximity or schedule expiry.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
