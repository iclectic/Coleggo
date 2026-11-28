# Pilot incident queue client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-incident-client-1a1a`

## Goal

Give facilitators a worksite-scoped Flutter queue to acknowledge, resolve or escalate commuting incident reports.

## Delivered

1. `GET /incidents` for submitted incidents in the caller's worksite.
2. `PATCH /incidents/:id` with worksite guard and status updates.
3. Incident queue screen with acknowledge / resolve / escalate actions.
4. Settings link and hardening integration coverage.

## Out of scope

- External case-management integrations.
- Character, licence or insurance verification.
