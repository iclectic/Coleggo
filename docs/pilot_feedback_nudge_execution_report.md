# Pilot suggest leave commute feedback after worksite arrival

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-feedback-nudge-1a1a`  
**Roadmap item:** 290

## Goal

After the driver marks arrival at worksite, nudge colleagues who still have pending peer feedback to leave brief behavioural tags, without stars or live GPS.

## Delivered

1. Trip card `suggestLeaveFeedback` and `suggestLeaveFeedbackLabel`  
2. Timing note and summary copy include the feedback prompt when pending  
3. Home next-journey card shows the nudge above the feedback panel  
4. Arrived-at-worksite notification body mentions feedback  

## Deferred

Automatic reminders on a timer after arrival. **Done** in item 348 (`docs/pilot_feedback_remind_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
