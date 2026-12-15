# Pilot journeys next rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journeys-next-limit-1a1a`  
**Roadmap item:** 173

## Goal

Slow authenticated next-journey polling with a per-user rate limit.

## Delivered

1. `journeys-next:<userId>` bucket (60 attempts per minute) on `GET /journeys/next` with HTTP 429  
2. Facilitator rate-limit diagnostics include the journeys-next policy  
3. Phase 1 integration asserts 429 after sixty next-journey probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|phase1.integration'
```
