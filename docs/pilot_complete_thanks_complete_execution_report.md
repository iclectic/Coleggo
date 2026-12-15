# Pilot complete nudge from thank-you state

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-complete-thanks-complete-1a1a`  
**Roadmap item:** 305

## Goal

When the driver can mark the commute complete and every eligible colleague has thanked them, tailor the complete prompt accordingly, without tips, payments, or live GPS.

## Delivered

1. `suggestMarkJourneyCompleteLabel` notes the all-thanked state when peer feedback is up to date  
2. Summary copy follows the same wording  

## Deferred

Auto-complete after all thanks and feedback are settled. **Done** in item 350 (`docs/pilot_thanks_feedback_complete_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
