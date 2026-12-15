# Pilot match ranking rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-match-limit-1a1a`  
**Roadmap item:** 166

## Goal

Slow authenticated match ranking and explain probing with a shared per-user rate limit beside the existing worksite-scoped matching.

## Delivered

1. Shared `match:<userId>` bucket (30 attempts per minute) on `GET /matches` and `GET /matches/:candidateProfileId` with HTTP 429  
2. Facilitator rate-limit diagnostics include the match policy  
3. Phase 1 integration asserts 429 after thirty match list probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase1.integration'
```
