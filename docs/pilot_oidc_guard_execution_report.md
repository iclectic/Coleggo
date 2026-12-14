# Pilot OIDC callback rate limit and audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-oidc-guard-1a1a`  
**Roadmap item:** 128

## Goal

Slow workplace OIDC callback probing with an IP rate limit, audit returning SSO sign-ins, and record failed exchanges without storing OIDC codes.

## Delivered

1. Prisma `DomainEventType.auth_oidc_signed_in` and `auth_oidc_callback_failed`  
2. `POST /auth/oidc/callback` IP bucket (`oidc-callback:<ip>`, 20 attempts per minute) with HTTP 429  
3. Existing-account callbacks audit method only; failures record reason and code length only  
4. Pilot integration asserts codes are absent from payloads; closed-set length 64  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited. First-time OIDC creates still use `auth_account_registered`.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|pilot.integration'
```
