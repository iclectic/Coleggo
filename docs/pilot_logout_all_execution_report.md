# Pilot sign-out-everywhere execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-logout-all-1a1a`  
**Roadmap item:** 141

## Goal

Let a signed-in colleague end every Coleggo refresh session at once, with a per-user rate limit and an audit that records the revoke count without storing tokens, and expose the action in Settings beside single-device Sign out.

## Delivered

1. `revokeAllRefreshTokens` helper and `POST /auth/logout-all` user bucket (`logout-all:<userId>`, 10 attempts per minute)  
2. Success audits reuse `auth_signed_out` with `method: all_sessions` and `revokedCount`  
3. Facilitator rate-limit diagnostics include the logout-all policy  
4. Flutter Settings “Sign out everywhere” (backend mode) via `AuthRepository.logoutEverywhere`  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Access JWTs still expire naturally after revoke. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase1.integration'
```
