# Pilot custom quiet hours picker

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-quiet-hours-1a1a`

## Goal

Let colleagues choose quiet-hours start and end times instead of a fixed 22:00 to 07:00 window, while keeping the existing preferences API.

## Shipped

1. Time pickers for quiet-hours start and end on Push deliveries.
2. Switch label shows the active window.
3. Saving still uses `PATCH /auth/preferences` with minute-of-day values.

## Explicitly deferred

- Real FCM / APNs delivery credentials.
- Live IdP credentials after human validation.

## Follow-up

- Overnight quiet-hours label: `docs/pilot_quiet_overnight_execution_report.md`.
