# Pilot auto-complete when peer feedback is settled

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-auto-complete-1a1a`  
**Roadmap item:** 349

## Goal

When every active Circle member has left peer feedback about every other active member after worksite arrival, mark the commute complete automatically, without stars or live GPS.

## Delivered

1. Shared `areAllPeerFeedbackSettled` helper  
2. After `POST /journeys/:id/feedback` creates a new row, auto-complete when settled  
3. `journey_completed` audit includes `autoCompleted` / `peer_feedback_settled`  
4. Members are notified that complete followed settled peer feedback  
5. Response flags `journeyAutoCompleted` and `allPeerFeedbackSettled`  

## Deferred

Auto-complete only after both thanks and feedback are settled. **Done** in item 350 (`docs/pilot_thanks_feedback_complete_execution_report.md`).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='commuteFeedback'
```
