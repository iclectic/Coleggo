# Pilot circle accept rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-circle-accept-limit-1a1a`  
**Roadmap item:** 156

## Goal

Slow authenticated circle join-accept probing with a per-user rate limit beside the existing membership audit and requester notifications.

## Delivered

1. `POST /circles/:id/accept` user bucket (`circle-accept:<userId>`, 20 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the circle-accept policy  
3. Phase 1 integration asserts 429 after twenty accept probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful accepts still emit `membership_accepted`. Rate-limit responses are not audited. Decline remains a separate slice.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase1.integration'
```
