# Pilot preferences rate limit and failure audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-preferences-guard-1a1a`  
**Roadmap item:** 137

## Goal

Slow authenticated quiet-hours preference probing with a per-user rate limit, and record failed preference updates beside successful ones.

## Delivered

1. Prisma `DomainEventType.preferences_failed`  
2. `PATCH /auth/preferences` user bucket (`preferences:<userId>`, 20 attempts per minute) with HTTP 429  
3. Failures record reason only (`invalid_format`, `profile_missing`)  
4. Facilitator rate-limit diagnostics include the preferences policy; closed-set length 70  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Successful updates still use `preferences_updated`. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|rateLimit|phase2.integration'
```
