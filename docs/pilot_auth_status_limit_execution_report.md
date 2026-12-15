# Pilot auth status rate limit execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-auth-status-limit-1a1a`  
**Roadmap item:** 186

## Goal

Slow unauthenticated auth provider status polling with a per-IP rate limit.

## Delivered

1. Shared `auth-status:<ip>` bucket (60 attempts per minute) on `GET /auth/oidc/status`, `GET /auth/oauth/status`, and `GET /auth/oauth/:provider/status` with HTTP 429  
2. Social integration asserts 429 after sixty OAuth status probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Rate-limit responses are not audited. IP-scoped policies are not listed in facilitator user rate-limit diagnostics.

## Proof

```bash
cd backend && npm test -- --testPathPattern='social.integration'
```
