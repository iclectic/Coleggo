# Pilot auth rate-limit diagnostics execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-auth-rate-diag-1a1a`  
**Roadmap item:** 134

## Goal

Surface the new per-user auth rate-limit buckets on the facilitator rate-limit diagnostics snapshot so staging 429s for password, verification and social link/unlink are visible beside join/confirm/message/telemetry.

## Delivered

1. `USER_RATE_LIMIT_POLICIES` entries for `set-password`, `verify-workplace`, `social-link`, `social-unlink`  
2. Snapshot unit coverage for remaining capacity on those keys  
3. Existing `GET /metrics/rate-limits` and Flutter API reliability screen pick them up without client changes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). IP-scoped login/register/refresh/OIDC/social-callback buckets remain out of the per-user snapshot (they are not user-keyed).

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit'
```
