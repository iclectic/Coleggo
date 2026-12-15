# Pilot jobs catalog rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-jobs-catalog-limit-1a1a`  
**Roadmap item:** 184

## Goal

Slow authenticated manual job catalogue polling with a per-user rate limit.

## Delivered

1. `jobs-catalog:<userId>` bucket (60 attempts per minute) on `GET /jobs/catalog` with HTTP 429  
2. Facilitator rate-limit diagnostics include the jobs-catalog policy  
3. Phase 1 integration asserts 429 after sixty catalogue probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|phase1.integration'
```
