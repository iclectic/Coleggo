# Pilot Circle join workplace-verification gate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-join-verify-gate-1a1a`  
**Roadmap item:** 217

## Goal

Block Circle join requests until the requester has current workplace verification, and keep joins inside the caller’s worksite.

## Delivered

1. `POST /circles/:id/join` returns 403 when workplace verification is missing or expired  
2. Join requests are limited to Circles at the caller’s worksite  
3. Phase 1 coverage for an unverified join attempt  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase1.integration|phase2.integration'
```
