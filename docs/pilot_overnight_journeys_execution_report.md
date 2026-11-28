# Pilot overnight journey generation

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-overnight-journeys-1a1a`

## Goal

Honour overnight departure windows when generating journey occurrences, so late-shift corridors stay creatable while the window is still open.

## Shipped

1. Shared parse helpers for `HH:MM-HH:MM` (overnight when end < start; reject zero length).
2. Journey generation schedules on the commuting-day window start and uses window end (next day when overnight) for past-skip.
3. Circle `PATCH` rejects invalid departure windows with overnight-aware copy.
4. Organiser commuting-days dialog clarifies departure-start day semantics for overnight corridors.
5. Organiser demo script exercises overnight windows and `POST /jobs/generate-journeys`.
6. Unit coverage for parse, overnight end, and Friday-into-Saturday scheduling.

## Explicitly deferred

- Live IdP / FCM credentials after human validation.

## Follow-up

- Overnight confirmation missed math: `docs/pilot_overnight_confirm_execution_report.md`.
