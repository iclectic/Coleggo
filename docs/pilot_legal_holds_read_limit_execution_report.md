# Pilot legal holds read rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-legal-holds-read-limit-1a1a`  
**Roadmap item:** 178

## Goal

Slow authenticated legal hold list polling with a per-user rate limit.

## Delivered

1. `legal-holds-read:<userId>` bucket (60 attempts per minute) on `GET /legal-holds` with HTTP 429  
2. Facilitator rate-limit diagnostics include the legal-holds-read policy  
3. Phase 3 integration asserts 429 after sixty legal-hold list probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|phase3.integration'
```
