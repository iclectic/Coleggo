# Pilot overnight confirmation missed math

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-overnight-confirm-1a1a`

## Goal

Stop marking overnight late-shift journeys as missed as soon as window start passes; wait until the overnight window end.

## Shipped

1. `shouldMarkJourneyMissed` helper: same-day windows still miss after `scheduledFor`; overnight waits for window end.
2. `advanceConfirmationWindows` loads Circle departure windows when evaluating unresolved journeys.
3. Unit coverage for same-day, overnight-open, and overnight-closed cases.

## Explicitly deferred

- Opening the confirmation window still keys off departure start (by design).
- Live IdP / FCM credentials after human validation.
