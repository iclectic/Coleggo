# Pilot manual jobs rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-jobs-guard-1a1a`  
**Roadmap item:** 143

## Goal

Slow authenticated facilitator spam of staging manual job triggers with a shared per-user rate limit across generate-journeys, advance-confirmation-windows, expire-requests and apply-retention.

## Delivered

1. Shared user bucket (`manual-job:<userId>`, 10 attempts per minute) on all four `POST /jobs/*` triggers with HTTP 429  
2. Facilitator rate-limit diagnostics include the manual-job policy  
3. Phase 1 integration asserts 429 after ten generate-journeys probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Production still disables manual jobs unless `ALLOW_MANUAL_JOBS=true`. Job success audits are unchanged. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase1.integration'
```
