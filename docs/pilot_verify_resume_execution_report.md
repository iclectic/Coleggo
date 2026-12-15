# Pilot resume Circles after workplace verification renewal

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-verify-resume-1a1a`  
**Roadmap item:** 224

## Goal

When a colleague renews workplace verification, automatically resume Circles that were paused only because verification had lapsed. Manual user pauses stay paused.

## Delivered

1. `pauseReason` on Circle memberships distinguishes verification-lapse pauses from user pauses  
2. Work-email OTP and workplace OIDC verification call `resumeMembershipsAfterVerification`  
3. Phase 1 proves pause-then-renew restores participation  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='pauseUnverifiedMemberships|resumeVerifiedMemberships|phase1.integration'
```
