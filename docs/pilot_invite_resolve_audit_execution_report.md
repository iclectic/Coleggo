# Pilot workplace invitation resolve audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-invite-resolve-audit-1a1a`  
**Roadmap item:** 121

## Goal

Record a domain audit event when an invitation code successfully resolves to a workplace, without storing the live code, so onboarding probes leave a trail beside rotate audits.

## Delivered

1. Prisma `DomainEventType.workplace_invitation_resolved`  
2. `POST /auth/redeem-invite` and `POST /workplaces/invite/resolve` record the event with source and workplace id only  
3. Phase 2 asserts both sources and excludes the raw code from payloads  
4. Closed-set unit coverage updated to length 54  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Invitation resolve IP rate limit shipped in `docs/pilot_invite_resolve_limit_execution_report.md`. Failed-resolve domain audit shipped in `docs/pilot_invite_fail_audit_execution_report.md`.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType|phase2.integration'
```
