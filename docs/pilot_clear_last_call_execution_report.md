# Pilot clear driver last call at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-last-call-1a1a`  
**Roadmap item:** 261

## Goal

Let verified drivers clear a previous last-call nudge at the agreed public pickup once they no longer need it, without live GPS.

## Delivered

1. `POST /journeys/:id/clear-last-call-pickup` with driver/organiser gate  
2. Trip card `canClearDriverLastCall`  
3. Domain audit `journey_driver_last_call_cleared`  
4. Home next-journey clear action  

## Deferred

Automatic last-call clearance from live timers or GPS.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart
```
