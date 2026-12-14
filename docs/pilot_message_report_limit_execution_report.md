# Pilot message report rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-message-report-limit-1a1a`  
**Roadmap item:** 146

## Goal

Slow authenticated message-report probing with a per-user rate limit beside the existing send rate limit and moderation audit trail.

## Delivered

1. `POST /messages/:id/report` user bucket (`message-report:<userId>`, 20 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the message-report policy  
3. Phase 3 integration asserts 429 after twenty report probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful reports still emit `moderation_reported`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase3.integration'
```
