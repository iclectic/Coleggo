# Pilot incidents read rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-incidents-read-limit-1a1a`  
**Roadmap item:** 176

## Goal

Slow authenticated incident queue polling with a per-user rate limit.

## Delivered

1. `incidents-read:<userId>` bucket (60 attempts per minute) on `GET /incidents` with HTTP 429  
2. Facilitator rate-limit diagnostics include the incidents-read policy  
3. Hardening integration asserts 429 after sixty incident-queue probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit.test|hardening.integration'
```
