# Pilot moderation queue client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-moderation-client-1a1a`

## Goal

Give facilitators a worksite-scoped Flutter queue to review flagged Circle message reports.

## Delivered

1. `GET /moderation/reports` for submitted reports in the caller's worksite.
2. Worksite guard on `PATCH /moderation/reports/:id`, restoring delivery state when reviewed/dismissed.
3. Moderation queue screen with review / dismiss / escalate actions.
4. Settings link and phase 2 coverage.

## Out of scope

- Cross-worksite moderator roles.
- Automated content classification beyond the existing report path.
