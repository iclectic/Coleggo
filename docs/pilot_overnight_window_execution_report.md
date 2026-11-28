# Pilot overnight departure windows

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-overnight-window-1a1a`

## Goal

Allow Circle departure windows that cross midnight (for example late-shift corridors), while still rejecting zero-length windows.

## Shipped

1. Parse/format helpers treat `end < start` as overnight.
2. Organiser departure-window dialog copy and validation updated.
3. Unit coverage for overnight and equal start/end rejection.
4. Circle summary chip shows `(overnight)` when the window crosses midnight.

## Explicitly deferred

- Live IdP / FCM credentials after human validation.

## Follow-up

- Journey generation overnight end math: `docs/pilot_overnight_journeys_execution_report.md`.
