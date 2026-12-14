# Pilot validation export rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-validation-export-limit-1a1a`  
**Roadmap item:** 152

## Goal

Slow authenticated validation-pack export probing with a per-user rate limit beside the existing session create/update limits.

## Delivered

1. `GET /validation/export` user bucket (`validation-export:<userId>`, 5 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the validation-export policy  
3. Validation integration asserts 429 after five export probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Exports remain facilitator-facing markdown/JSON dumps. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|validation.integration'
```
