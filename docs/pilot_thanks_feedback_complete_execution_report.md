# Pilot auto-complete after thanks and peer feedback settle

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-thanks-feedback-complete-1a1a`  
**Roadmap item:** 350

## Goal

Mark the commute complete automatically only when every eligible thank-you and every peer feedback row is settled after worksite arrival, without tips, stars, or live GPS.

## Delivered

1. Shared `tryAutoCompleteSettledJourney` helper requiring both settled gates  
2. Feedback create path and thank-you path both attempt auto-complete  
3. `journey_completed` audit reason `thanks_and_feedback_settled`  
4. Response flags for settled thanks/feedback and `journeyAutoCompleted`  

## Deferred

Push deep-link into the completed trip summary. **Done** in item 351 (`docs/pilot_complete_deeplink_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='autoCompleteSettledJourney|commuteFeedback'
```
