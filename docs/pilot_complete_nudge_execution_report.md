# Pilot stronger complete nudge from feedback state

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-nudge-1a1a`  
**Roadmap item:** 295

## Goal

When the driver can mark the commute complete, tailor the prompt to whether peer feedback is still pending, without live GPS and without auto-completing.

## Delivered

1. `suggestMarkJourneyCompleteLabel` notes when peer feedback is up to date  
2. Alternate copy when pending peer feedback remains  
3. Summary copy follows the same wording  

## Deferred

Auto-complete after feedback is fully submitted. **Done** in item 349 (`docs/pilot_auto_complete_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
