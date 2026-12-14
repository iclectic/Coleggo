# Pilot workplace invitation rotate organiser guard execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-invite-rotate-guard-1a1a`  
**Roadmap item:** 105

## Goal

Restrict workplace invitation-code rotation to Circle organisers (and drivers treated as lead) at the caller's worksite, while still letting any verified member view and share the code.

## Delivered

1. `canRotateWorkplaceInvitation` worksite lead check (non-archived Circles only)  
2. `GET /workplaces/me/invitation` returns `canRotate`  
3. `POST /workplaces/me/invitation/rotate` returns HTTP 403 for non-organisers  
4. Flutter invitation screen hides rotate for passengers and explains why  
5. Unit coverage for the lead check; Phase 2 asserts passenger 403 and organiser rotate  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Persisting `corridorBand` on `CommuteCircle` shipped in `docs/pilot_corridor_band_persist_execution_report.md`.

## Proof

```bash
cd backend && npm test -- --testPathPattern='workplaceAccess|phase2.integration'
```
