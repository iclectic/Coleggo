# Pilot passenger thank-you

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-passenger-thanks-1a1a`  
**Roadmap item:** 298

## Goal

Let passengers thank the driver after worksite arrival as a manual courtesy signal, without tips, payments, or live GPS.

## Delivered

1. `thankedDriverAt` on attendance plus `journey_passenger_thanked` domain event  
2. `POST /journeys/:id/thanks` with workplace verification and rate limit  
3. Trip card thanks roster, label, and thank-driver CTA  
4. Flutter model, repository, controller, and home trip-card action  

## Deferred

Clear/undo thank-you. **Done** in item 299 (`docs/pilot_clear_thanks_execution_report.md`). Cost-share prompts after thanks. **Done** in item 360 (`docs/pilot_thanks_cost_share_execution_report.md`). Tip rails remain out of scope.

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard|rateLimit|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart lib/features/state/app_controller.dart lib/data/repositories/
```
