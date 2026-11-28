# Pilot Circle departure window organiser client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-departure-window-1a1a`

## Goal

Let organisers edit the Circle departure window from Flutter, map the API `HH:MM-HH:MM` string into the client model, and keep journey generation aligned with the saved window.

## Shipped

1. Parse/format helpers for departure windows.
2. Backend Circle mapping uses `departureWindow` when present.
3. Organiser **Edit departure window** time pickers on Circle details.
4. Audit event `circle.departure_window_updated`.

## Explicitly deferred

- Overnight windows that wrap past midnight.
- Live IdP / FCM credentials after human validation.
