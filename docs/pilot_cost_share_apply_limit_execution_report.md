# Pilot cost-share apply rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-cost-share-apply-limit-1a1a`  
**Roadmap item:** 161

## Goal

Slow authenticated circle cost-share apply probing with a per-user rate limit beside the existing cost-share audit and member notifications.

## Delivered

1. `cost-share-apply:<userId>` bucket (10 attempts per minute) on `POST /circles/:id/cost-share/apply` with HTTP 429  
2. Facilitator rate-limit diagnostics include the cost-share-apply policy  
3. Hardening integration asserts 429 after ten cost-share apply probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful apply and clear still emit their existing audits and member notifications. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|hardening.integration'
```
