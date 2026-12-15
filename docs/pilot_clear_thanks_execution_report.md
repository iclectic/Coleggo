# Pilot clear passenger thank-you

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-clear-thanks-1a1a`  
**Roadmap item:** 299

## Goal

Let a passenger clear a mistaken thank-you after worksite arrival, without tips, payments, or live GPS.

## Delivered

1. `POST /journeys/:id/clear-thanks` with shared thank-you rate limit and `journey_passenger_thanked_cleared`  
2. Trip card `canClearThanks` when the viewer has thanked the driver  
3. Flutter clear thank-you CTA on the home trip card  

## Deferred

Timed auto-expiry of thank-you signals after the working day. **Done** in item 341 (`docs/pilot_thanks_expiry_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart lib/data/repositories/
```
