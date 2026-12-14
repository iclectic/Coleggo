# Pilot logout refresh-token revoke execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-logout-revoke-1a1a`  
**Roadmap item:** 140

## Goal

End the server session on Sign out by revoking the presented refresh token, with IP rate limiting and audits that never store the token, while Flutter still clears local storage even if the revoke call fails.

## Delivered

1. Prisma `DomainEventType.auth_signed_out` and `auth_logout_failed`  
2. `revokeRefreshToken` helper and `POST /auth/logout` IP bucket (`logout:<ip>`, 30 attempts per minute)  
3. Failures record reason and token length only (`invalid_format`, `invalid_token`)  
4. `BackendAuthRepository.logout` posts `/auth/logout` then clears local tokens  
5. Phase 1 asserts refresh reuse after logout returns 401; closed-set length 74  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Sign-out-everywhere (revoke all refresh tokens for a user) remains optional. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|phase1.integration'
```
