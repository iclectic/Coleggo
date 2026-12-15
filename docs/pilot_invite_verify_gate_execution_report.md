# Pilot invitation rotate workplace-verification gate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-invite-verify-gate-1a1a`  
**Roadmap item:** 219

## Goal

Hide and protect workplace invitation codes until the caller has current workplace verification, so only verified organisers can rotate codes.

## Delivered

1. `GET /workplaces/me/invitation` returns `invitationCode: null` and `canRotate: false` when verification is not current  
2. `POST /workplaces/me/invitation/rotate` returns 403 until verification is current  
3. Flutter invitation screen explains the verification requirement  
4. Phase 2 coverage for the unverified rotate path  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase2.integration'
```
