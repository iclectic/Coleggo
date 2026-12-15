# Pilot notification list rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-notif-list-limit-1a1a`  
**Roadmap item:** 171

## Goal

Slow authenticated notification inbox polling with a per-user rate limit beside the existing mark-read limits.

## Delivered

1. `notif-list:<userId>` bucket (60 attempts per minute) on `GET /notifications` with HTTP 429  
2. Facilitator rate-limit diagnostics include the notif-list policy  
3. Phase 2 integration asserts 429 after sixty inbox list probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|phase2.integration'
```
