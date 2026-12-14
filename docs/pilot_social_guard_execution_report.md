# Pilot social OAuth rate limit and audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-social-guard-1a1a`  
**Roadmap item:** 127

## Goal

Slow social OAuth callback probing with an IP rate limit, audit returning social sign-ins, and record failed callbacks without storing OAuth codes.

## Delivered

1. Prisma `DomainEventType.auth_social_signed_in` and `auth_social_callback_failed`  
2. `POST /auth/oauth/:provider/callback` IP bucket (`social-oauth:<ip>`, 20 attempts per minute) with HTTP 429  
3. Existing-identity callbacks audit provider only; failures record reason and code length only  
4. Social integration asserts codes are absent from payloads; closed-set length 62  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited. New social registrations still use `auth_social_registered`.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|social.integration'
```
