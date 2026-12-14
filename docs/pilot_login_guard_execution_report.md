# Pilot login rate limit and audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-login-guard-1a1a`  
**Roadmap item:** 125

## Goal

Slow email/password credential stuffing with a shared IP rate limit, and leave a domain audit trail for successful and failed sign-ins without storing passwords or full email addresses.

## Delivered

1. Prisma `DomainEventType.auth_login_succeeded` and `auth_login_failed`  
2. `POST /auth/login` IP bucket (`login:<ip>`, 20 attempts per minute) with HTTP 429  
3. Success and failure audits record method/reason and email domain only  
4. Social integration asserts audits exclude passwords and full emails; closed-set length 58  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|social.integration'
```
