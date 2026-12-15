# Pilot notification read rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-notif-read-limit-1a1a`  
**Roadmap item:** 165

## Goal

Slow authenticated notification mark-read probing with a shared per-user rate limit on single and bulk read endpoints.

## Delivered

1. Shared `notif-read:<userId>` bucket (30 attempts per minute) on `POST /notifications/read-all` and `POST /notifications/:id/read` with HTTP 429  
2. Facilitator rate-limit diagnostics include the notif-read policy  
3. Phase 2 integration asserts 429 after thirty read-all probes  
4. Register `/read-all` before `/:id/read` so the bulk path is not captured as an id  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase2.integration'
```
