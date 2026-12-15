# Pilot suggest thank the driver after worksite arrival

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-suggest-thanks-1a1a`  
**Roadmap item:** 300

## Goal

After worksite arrival, nudge passengers who can still thank the driver with clear courtesy copy, without tips, payments, or live GPS.

## Delivered

1. Trip card `suggestThankDriver` and `suggestThankDriverLabel`  
2. Timing note and summary copy include the thank-you prompt when available  
3. Home next-journey card shows the nudge above the thank-driver button  

## Deferred

Automatic thank-you reminders on a timer after complete. **Done** in item 347 (`docs/pilot_thanks_remind_execution_report.md`). Peer-feedback reminders after arrival. **Done** in item 348 (`docs/pilot_feedback_remind_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
