# Pilot passenger boarded signal

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-passenger-boarded-1a1a`  
**Roadmap item:** 240

## Goal

Let verified Circle members mark that they have boarded at the agreed public pickup, so the driver and colleagues see who is in the car without live GPS.

## Delivered

1. `POST /journeys/:id/boarded` with verification and active-member gate  
2. `boardedAt` on attendances (also sets travelling and acknowledges/waiting if needed)  
3. Trip card fields `boardedCount`, `boardedByMe`, and `canMarkBoarded`  
4. Driver/organiser notification when a colleague has boarded  
5. Home next-journey card action for members  

## Deferred

Live map tracking, seat sensors, and automatic geofenced boarding detection.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|phase1.integration'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
