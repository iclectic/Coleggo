# Pilot OAuth and OIDC start rate limits execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-oauth-start-guard-1a1a`  
**Roadmap item:** 139

## Goal

Slow unauthenticated authorize-URL harvesting on Google/Apple/Microsoft social start and workplace OIDC start with shared IP rate limits beside the existing callback guards.

## Delivered

1. `GET /auth/oidc/start` IP bucket (`oidc-start:<ip>`, 20 attempts per minute) with HTTP 429  
2. `GET /auth/oauth/:provider/start` IP bucket (`social-oauth-start:<ip>`, 20 attempts per minute) with HTTP 429  
3. Social and pilot integration asserts 429 after twenty start probes  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Callback success/failure audits remain unchanged. Start responses are not audited. IP buckets stay out of the per-user facilitator snapshot.

## Proof

```bash
cd backend && npm test -- --testPathPattern='social.integration|pilot.integration'
```
