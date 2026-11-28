# Pilot facilitator jobs client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-jobs-client-1a1a`

## Goal

Give facilitators a Flutter surface to discover and run staging manual jobs: journey generation, confirmation windows, request expiry and retention.

## Delivered

1. `GET /jobs/catalog` listing available manual jobs and whether they are allowed.
2. Facilitator jobs screen with run-now actions and result summaries.
3. Settings link under backend-mode prototype tools.

## Out of scope

- Production schedulers (manual jobs remain gated by `ALLOW_MANUAL_JOBS` in production).
- Job history persistence beyond the in-session result panel.
