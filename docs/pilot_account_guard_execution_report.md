# Pilot account export and delete rate limits execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-account-guard-1a1a`  
**Roadmap item:** 136

## Goal

Slow authenticated account-data harvest and deletion probing with per-user rate limits on export and account delete, and surface those buckets on facilitator rate-limit diagnostics.

## Delivered

1. `GET /auth/export` user bucket (`account-export:<userId>`, 5 attempts per minute) with HTTP 429  
2. `DELETE /auth/account` user bucket (`account-delete:<userId>`, 5 attempts per minute) with HTTP 429  
3. `USER_RATE_LIMIT_POLICIES` entries so `GET /metrics/rate-limits` shows remaining capacity  
4. Phase 3 integration asserts 429 after five export and five delete attempts  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful exports still audit `account_exported`; legal-hold blocks and successful deletes still audit as before. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase3.integration'
```
