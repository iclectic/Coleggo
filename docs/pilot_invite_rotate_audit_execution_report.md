# Pilot workplace invitation rotate audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-invite-rotate-audit-1a1a`  
**Roadmap item:** 100

## Goal

Record a domain audit event when a workplace invitation code is rotated, without storing the live code in the audit trail.

## Delivered

1. Prisma `DomainEventType.workplace_invitation_rotated` plus migration  
2. `POST /workplaces/me/invitation/rotate` records the event on the worksite subject  
3. Payload marks rotation without echoing the invitation code  
4. Phase 2 integration asserts the actor-scoped audit event  
5. Closed-set unit coverage updated to length 41  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Restricting rotate to organisers only shipped in `docs/pilot_invite_rotate_guard_execution_report.md`.

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='domainEventType'
```
