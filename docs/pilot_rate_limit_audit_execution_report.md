# Pilot rate-limit exceeded audit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-rate-limit-audit-1a1a`  
**Roadmap item:** 191

## Goal

Leave a domain audit trail when join and confirmation writes are blocked by in-process rate limits.

## Delivered

1. Prisma `DomainEventType.rate_limit_exceeded`  
2. Optional audit metadata on `respondRateLimited` (`keyPrefix`, actor user id)  
3. Join and confirmation 429 paths record the event with no request body in the payload  
4. Phase 2 integration asserts a join 429 emits `rate_limit_exceeded` with `keyPrefix: join`  

## Deferred

Auditing every remaining 429 route. Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|phase2.integration|rateLimit.test'
```
