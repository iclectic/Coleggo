# Pilot IP rate-limit policy catalogue execution report

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-ip-rate-policies-1a1a`  
**Roadmap item:** 208

## Goal

Catalogue every per-IP in-process rate-limit policy used by routes so facilitator diagnostics stay aligned with the live surface.

## Delivered

1. `IP_RATE_LIMIT_POLICIES` lists register, login, refresh, logout, invite resolve, OAuth/OIDC and public workplace catalogue buckets  
2. Coverage test requires every route `checkRateLimit` prefix to appear in user or IP policy catalogues  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='rateLimitAuditCoverage'
```
