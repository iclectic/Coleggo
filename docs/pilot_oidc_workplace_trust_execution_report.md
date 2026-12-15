# Pilot workplace OIDC trust alignment

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-oidc-workplace-trust-1a1a`  
**Roadmap item:** 215

## Goal

When workplace SSO succeeds and the IdP email matches the selected worksite allowlist, set `workplaceVerified` on the server so Flutter cannot invent trust.

## Delivered

1. OIDC callback applies allowlist-matched `workplaceVerified` with `method: workplace_oidc` audit  
2. Flutter workplace SSO reads verified state from the auth payload instead of hard-coding true  
3. Pilot connectivity test asserts server-side verification after mock SSO  

## Deferred

Live Entra/Okta/Auth0 credentials after human validation (roadmap item 62). Consumer social OAuth stays account-only and does not grant workplace trust.

## Proof

```bash
cd backend && npm test -- --testPathPattern='pilot.integration'
```
