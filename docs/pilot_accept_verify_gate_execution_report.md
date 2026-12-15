# Pilot Circle accept workplace-verification gate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-accept-verify-gate-1a1a`  
**Roadmap item:** 221

## Goal

Require current workplace verification for both the organiser accepting a join request and the colleague being admitted.

## Delivered

1. `POST /circles/:id/accept` returns 403 when the organiser is not currently verified  
2. Accept also returns 403 when the requester’s verification has lapsed  
3. Phase 1 coverage for both blocked paths  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase1.integration|phase2.integration|phase3.integration|pilot.integration'
```
