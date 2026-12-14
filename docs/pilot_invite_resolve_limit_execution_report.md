# Pilot workplace invitation resolve rate limit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-invite-resolve-limit-1a1a`  
**Roadmap item:** 122

## Goal

Slow invitation-code probing by sharing an IP rate limit across `POST /auth/redeem-invite` and `POST /workplaces/invite/resolve`.

## Delivered

1. Shared `invite-resolve:<ip>` bucket (20 lookups per minute)  
2. HTTP 429 with `retryAfterSeconds` when exceeded  
3. Phase 2 asserts the shared limit across both routes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Push test send audit shipped in `docs/pilot_push_test_audit_execution_report.md`. Failed-resolve domain audit shipped in `docs/pilot_invite_fail_audit_execution_report.md`.

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase2.integration|rateLimit'
```
