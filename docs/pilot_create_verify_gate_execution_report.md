# Pilot Circle create workplace-verification gate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-create-verify-gate-1a1a`  
**Roadmap item:** 218

## Goal

Block Circle creation through `POST /auth/migrate` until the organiser has current workplace verification.

## Delivered

1. Migrate with Circles returns 403 when workplace verification is missing or expired  
2. Profile-only migrate remains available without verification  
3. Phase 1 coverage for an unverified create attempt; suites verify organisers before migrate  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase1.integration|phase2.integration|phase3.integration|pilot.integration|hardening.integration'
```
