# Pilot journey confirmation workplace-verification gate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-journey-verify-gate-1a1a`  
**Roadmap item:** 222

## Goal

Keep journey confirmation and backup-driver selection inside currently verified workplace membership. Journey cancel stays available so colleagues can still step aside safely if verification has lapsed.

## Delivered

1. `POST /journeys/:id/confirm` returns 403 when verification is missing or expired  
2. `POST /journeys/:id/backup` requires a verified actor and a verified backup driver  
3. Phase 1 coverage for the blocked confirmation path  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase1.integration|phase3.integration|pilot.integration'
```
