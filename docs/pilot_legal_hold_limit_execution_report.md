# Pilot legal hold place/release rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-legal-hold-limit-1a1a`  
**Roadmap item:** 144

## Goal

Slow authenticated legal-hold place and release churn with a shared per-user rate limit beside the existing worksite-lead guard and place/release audits.

## Delivered

1. Shared `POST /legal-holds` and `POST /legal-holds/:id/release` user bucket (`legal-hold:<userId>`, 10 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the legal-hold policy  
3. Phase 3 integration asserts 429 after ten place probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Place/release success audits and organiser-only access are unchanged. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase3.integration'
```
