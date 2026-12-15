# Pilot requests mine rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-requests-mine-limit-1a1a`  
**Roadmap item:** 174

## Goal

Slow authenticated request-inbox polling with a per-user rate limit.

## Delivered

1. `requests-mine:<userId>` bucket (60 attempts per minute) on `GET /requests/mine` with HTTP 429  
2. Facilitator rate-limit diagnostics include the requests-mine policy  
3. Hardening integration asserts 429 after sixty request-inbox probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|hardening.integration'
```
