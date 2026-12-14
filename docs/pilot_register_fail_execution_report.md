# Pilot register failure audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-register-fail-1a1a`  
**Roadmap item:** 129

## Goal

Leave a domain audit trail when email registration fails, without storing passwords or full email addresses, and apply the IP rate limit before schema validation so probing counts toward the bucket.

## Delivered

1. Prisma `DomainEventType.auth_register_failed`  
2. `POST /auth/register` and `POST /auth/register-account` record source, reason and email domain only  
3. Rate limit checked first; 429 responses include `retryAfterSeconds`  
4. Phase 1 asserts `email_taken` excludes full email and password; closed-set length 65  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|phase1.integration'
```
