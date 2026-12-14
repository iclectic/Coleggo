# Pilot workplace invitation resolve failure audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-invite-fail-audit-1a1a`  
**Roadmap item:** 124

## Goal

Record a domain audit event when invitation resolve fails (unknown code or invalid format), without storing the attempted code, so probing sits beside successful resolve and rotate audits.

## Delivered

1. Prisma `DomainEventType.workplace_invitation_resolve_failed`  
2. `POST /auth/redeem-invite` and `POST /workplaces/invite/resolve` record failures with source, reason and code length only  
3. Phase 2 asserts both sources, `not_found` / `invalid_format`, and excludes the raw code from payloads  
4. Closed-set unit coverage updated to length 56  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited (the shared IP bucket already bounds probing).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|phase2.integration'
```
