# Pilot thank-you nudge after commute complete

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-thanks-nudge-1a1a`  
**Roadmap item:** 301

## Goal

When the driver marks the commute complete, keep the courtesy thank-you prompt visible for passengers who have not thanked yet, without tips, payments, or live GPS.

## Delivered

1. Stronger `suggestThankDriverLabel` and timing note when the journey is complete and thanking is still available  
2. Complete notification body mentions thank-you for colleagues who have not thanked the driver  
3. Summary copy still includes the thank-you prompt line  

## Deferred

Automatic thank-you reminders on a timer after complete. **Done** in item 347 (`docs/pilot_thanks_remind_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
