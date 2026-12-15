# Pilot circle leave rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-circle-leave-limit-1a1a`  
**Roadmap item:** 158

## Goal

Slow authenticated circle-leave probing with a per-user rate limit beside the existing leave guards and membership audit trail.

## Delivered

1. `POST /circles/:id/leave` user bucket (`circle-leave:<userId>`, 10 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the circle-leave policy  
3. Phase 2 integration asserts 429 after ten leave probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful leaves still emit membership leave audits where applicable. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase2.integration'
```
