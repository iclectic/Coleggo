# Pilot social link rate limit and failure audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-social-link-guard-1a1a`  
**Roadmap item:** 130

## Goal

Slow authenticated social-link probing with a per-user rate limit, and record failed link attempts without storing OAuth codes or passwords.

## Delivered

1. Prisma `DomainEventType.auth_social_link_failed`  
2. `POST /auth/oauth/:provider/link` user bucket (`social-link:<userId>`, 20 attempts per minute) with HTTP 429  
3. Failures record provider and reason only (`invalid_password`, `exchange_failed`, and related)  
4. Social integration asserts codes and passwords are absent from payloads; closed-set length 66  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful links still use `auth_social_linked`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|social.integration'
```
