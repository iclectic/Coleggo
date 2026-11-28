# Pilot Circle commuting days organiser client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-circle-days-1a1a`

## Goal

Let organisers change which weekdays a Circle runs, so capacity and journey generation stay aligned with the real corridor pattern.

## Shipped

1. `PATCH /circles/:id` accepts `days` (1 to 7, Mon to Sun) with dedupe/sort.
2. Audit event `circle.days_updated`.
3. Organiser **Edit commuting days** chip dialog on Circle details.
4. Local/backend repository wiring for `days` updates.
5. Phase 2 assertion for day updates.

## Explicitly deferred

- Overnight / multi-week patterns.
- Live IdP / FCM credentials after human validation.
