# Pilot transfer organiser rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-transfer-organiser-limit-1a1a`  
**Roadmap item:** 163

## Goal

Slow authenticated organiser-transfer probing with a per-user rate limit beside the existing transfer guards and audits.

## Delivered

1. `transfer-organiser:<userId>` bucket (10 attempts per minute) on `POST /circles/:id/transfer-organiser` with HTTP 429  
2. Facilitator rate-limit diagnostics include the transfer-organiser policy  
3. Phase 2 integration asserts 429 after ten transfer probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful transfers still emit their existing audits and notifications. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase2.integration'
```
