# Pilot messages read rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-messages-read-limit-1a1a`  
**Roadmap item:** 175

## Goal

Slow authenticated circle message inbox polling with a per-user rate limit.

## Delivered

1. `messages-read:<userId>` bucket (60 attempts per minute) on `GET /circles/:id/messages` with HTTP 429  
2. Facilitator rate-limit diagnostics include the messages-read policy  
3. Phase 2 integration asserts 429 after sixty message-inbox probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|phase2.integration'
```
