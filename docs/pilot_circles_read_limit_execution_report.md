# Pilot circles read rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-circles-read-limit-1a1a`  
**Roadmap item:** 172

## Goal

Slow authenticated circle list and detail probing with a shared per-user rate limit across circle read endpoints.

## Delivered

1. Shared `circles-read:<userId>` bucket (60 attempts per minute) on `GET /circles`, `GET /circles/:id`, `GET /circles/:id/cost-share-suggestion` and `GET /circles/:id/attendance-summary` with HTTP 429  
2. Facilitator rate-limit diagnostics include the circles-read policy  
3. Phase 2 integration asserts 429 after sixty circle list probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|phase2.integration'
```
