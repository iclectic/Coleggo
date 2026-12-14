# Pilot rate-limit diagnostics client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-rate-limit-client-1a1a`

## Goal

Show facilitators the in-process remaining capacity for known per-user rate limits while diagnosing staging 429s.

## Shipped

1. `snapshotUserRateLimits` helper for join / confirm / message / telemetry policies (auth policies added later in `docs/pilot_auth_rate_diag_execution_report.md`).
2. `GET /metrics/rate-limits` with a clear staging-only note.
3. API reliability Flutter screen section for remaining counts.
4. Unit coverage for the snapshot helper.

## Explicitly deferred

- Cross-instance Redis quotas.
- Live IdP / FCM credentials after human validation.
