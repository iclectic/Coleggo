# Pilot migrate rate limit and audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-migrate-guard-1a1a`  
**Roadmap item:** 138

## Goal

Slow authenticated local-to-backend migration probing with a per-user rate limit, and record failed and successful migrate attempts without storing local profile payloads.

## Delivered

1. Prisma `DomainEventType.auth_migrated` and `auth_migrate_failed`  
2. `POST /auth/migrate` user bucket (`migrate:<userId>`, 10 attempts per minute) with HTTP 429  
3. Failures record reason only (`invalid_format`, `profile_missing`); success records circle/membership counts  
4. Facilitator rate-limit diagnostics include the migrate policy; closed-set length 72  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Circle create via migrate still emits `circle_created`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|rateLimit|phase1.integration'
```
