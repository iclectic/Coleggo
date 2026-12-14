# Pilot privacy and retention client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-retention-client-1a1a`

## Goal

Give facilitators and colleagues a Flutter surface for account export, legal-hold visibility and staging retention runs.

## Delivered

1. `GET /auth/privacy-status` with legal-hold flag and retention window summary.
2. Privacy and retention screen: export JSON (copyable), apply retention, show purge counts.
3. Settings links into the new screen for export and facilitator tools.

## Out of scope

- Production scheduler for retention (still manual via `ALLOW_MANUAL_JOBS`).
- Creating or lifting legal holds from the Flutter client (API in `docs/pilot_legal_hold_api_execution_report.md`; client in `docs/pilot_legal_hold_client_execution_report.md`).
