# Pilot circle decline rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-circle-decline-limit-1a1a`  
**Roadmap item:** 157

## Goal

Slow authenticated circle join-decline probing with a per-user rate limit beside the existing decline audit and requester notifications.

## Delivered

1. `POST /circles/:id/decline` user bucket (`circle-decline:<userId>`, 20 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the circle-decline policy  
3. Phase 1 integration asserts 429 after twenty decline probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful declines still emit `request_declined`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase1.integration'
```
