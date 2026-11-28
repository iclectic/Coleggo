# Pilot quiet hours overnight label

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-quiet-overnight-1a1a`

## Goal

Show when quiet hours cross midnight, matching the overnight departure-window copy pattern.

## Shipped

1. Quiet hours switch and save snackbar append `(overnight)` when end is earlier than start.
2. Subtitle clarifies overnight quiet-hours behaviour.
3. Reuses shared `isOvernightDepartureWindow` / `formatMinutes` helpers.

## Explicitly deferred

- Live IdP / FCM credentials after human validation.
