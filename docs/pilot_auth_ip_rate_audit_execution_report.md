# Pilot auth IP rate-limit audit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-auth-ip-rate-audit-1a1a`  
**Roadmap item:** 205

## Goal

Leave a domain audit trail when IP-keyed auth writes are blocked by in-process rate limits.

## Delivered

1. IP-keyed auth write 429 paths record `rate_limit_exceeded` for `register`, `register-account`, `invite-resolve`, `login`, `oidc-start`, `oidc-callback`, `social-oauth-start`, `social-oauth`, `refresh` and `logout`  
2. Hardening integration asserts login and register-account audits  

## Deferred

Read-path auth 429 audits (optional). Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='hardening.integration'
```
