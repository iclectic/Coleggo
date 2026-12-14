# Pilot refresh token rate limit and audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-refresh-guard-1a1a`  
**Roadmap item:** 126

## Goal

Slow refresh-token probing with an IP rate limit, and leave a domain audit trail for successful and failed rotations without storing refresh tokens.

## Delivered

1. Prisma `DomainEventType.auth_token_refreshed` and `auth_token_refresh_failed`  
2. `POST /auth/refresh` IP bucket (`refresh:<ip>`, 30 attempts per minute) with HTTP 429  
3. Success and failure audits record method/reason and token length only  
4. Phase 1 asserts audits exclude raw tokens; closed-set length 60  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|phase1.integration'
```
