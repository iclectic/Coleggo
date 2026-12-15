# Pilot commute feedback working-day expiry

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-expiry-1a1a`  
**Roadmap item:** 340

## Goal

Clear peer commute feedback tags after the UTC working day so behavioural marks do not linger, without inventing live GPS.

## Delivered

1. Working-day expiry helpers (`commuteFeedbackExpiresAt` / `isCommuteFeedbackExpired`)  
2. Trip card and feedback targets hide tags once the day has ended  
3. Refresh refuses expired rows; purge job `POST /jobs/expire-commute-feedback` deletes them with audit  
4. Trip card note that peer feedback tags clear after the working day  
5. Flutter shows the working-day note on the home trip card  

## Deferred

Timed auto-expiry of thank-you signals after the working day. **Done** in item 341 (`docs/pilot_thanks_expiry_execution_report.md`).

## Proof

```bash
cd backend && npx prisma generate && npx tsc --noEmit && npm test -- --testPathPattern='commuteFeedback|expireCommuteFeedback|journeyTripCard|domainEventType'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
