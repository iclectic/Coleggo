# Pilot validation session rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-validation-session-limit-1a1a`  
**Roadmap item:** 150

## Goal

Slow authenticated validation-session probing with a per-user rate limit beside the existing session audit trail.

## Delivered

1. `POST /validation/sessions` user bucket (`validation-session:<userId>`, 10 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the validation-session policy  
3. Hardening integration asserts 429 after ten create probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful creates still emit `validation_session_recorded`. Rate-limit responses are not audited. Session updates remain a separate slice.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|hardening.integration'
```
