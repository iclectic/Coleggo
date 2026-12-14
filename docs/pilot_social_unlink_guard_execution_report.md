# Pilot social unlink rate limit and failure audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-social-unlink-guard-1a1a`  
**Roadmap item:** 133

## Goal

Slow authenticated social-unlink probing with a per-user rate limit, and record failed unlink attempts (especially last-method refusals) beside successful unlinks.

## Delivered

1. Prisma `DomainEventType.auth_social_unlink_failed`  
2. `DELETE /auth/oauth/:provider/link` user bucket (`social-unlink:<userId>`, 20 attempts per minute) with HTTP 429  
3. Failures record provider and reason (`last_method`, `not_linked`, `unknown_provider`)  
4. Social integration asserts last-method refusal is audited; closed-set length 69  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful unlinks still use `auth_social_unlinked`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|social.integration'
```
