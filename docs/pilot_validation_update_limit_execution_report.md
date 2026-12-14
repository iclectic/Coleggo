# Pilot validation session update rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-validation-update-limit-1a1a`  
**Roadmap item:** 151

## Goal

Slow authenticated validation-session update probing with a per-user rate limit beside the existing create limit and update audit trail.

## Delivered

1. `PATCH /validation/sessions/:id` user bucket (`validation-session-update:<userId>`, 20 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the validation-session-update policy  
3. Hardening integration asserts 429 after twenty update probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful updates still emit `validation_session_updated`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|hardening.integration'
```
