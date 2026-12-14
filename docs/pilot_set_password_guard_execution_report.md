# Pilot set-password rate limit and failure audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-set-password-guard-1a1a`  
**Roadmap item:** 131

## Goal

Slow password set/change probing with a per-user rate limit, and record failed attempts without storing passwords.

## Delivered

1. Prisma `DomainEventType.auth_password_failed`  
2. `POST /auth/set-password` user bucket (`set-password:<userId>`, 10 attempts per minute) with HTTP 429  
3. Failures record reason only (`invalid_format`, `missing_current`, `invalid_current`)  
4. Social integration asserts passwords are absent from payloads; closed-set length 67  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful set/change still use `auth_password_set` / `auth_password_changed`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|social.integration'
```
