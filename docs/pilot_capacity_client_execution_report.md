# Pilot capacity hints organiser client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-capacity-client-1a1a`

## Goal

Give organisers a dedicated Flutter surface for employer-safe corridor capacity gaps, with demand, seat supply and gap counts.

## Delivered

1. Capacity hints include a numeric `gap` and clearer demand/supply messaging.
2. `GET /metrics/capacity-hints` dedicated endpoint with audit event.
3. Flutter Capacity hints screen linked from Settings.
4. Efficiency metrics screen shows gap alongside existing hints.

## Out of scope

- Exact home locations (never exposed).
- Automated Circle creation from under-served corridors.
