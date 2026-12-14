# Pilot invitation rotate rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-invite-rotate-limit-1a1a`  
**Roadmap item:** 145

## Goal

Slow authenticated workplace invitation-code rotation with a per-user rate limit beside the existing organiser-only guard and rotate audit.

## Delivered

1. `POST /workplaces/me/invitation/rotate` user bucket (`invite-rotate:<userId>`, 10 attempts per minute) with HTTP 429  
2. Facilitator rate-limit diagnostics include the invite-rotate policy  
3. Phase 2 integration asserts 429 after ten rotate probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Organiser-only access and `workplace_invitation_rotated` audits are unchanged. Rate-limit responses are not audited.

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimit|phase2.integration'
```
