# Pilot register and OIDC create audit execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-register-audit-1a1a`  
**Roadmap item:** 114

## Goal

Close the account-create audit gap so full-profile email register and first-time mock OIDC create record `auth_account_registered`, matching lightweight email and social register paths.

## Delivered

1. `POST /auth/register` records `auth_account_registered` with `method: "email_full_profile"`  
2. First-time `POST /auth/oidc/callback` create records `auth_account_registered` with `method: "oidc"`  
3. Phase 1 and pilot integration assert both audit paths  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Validation session device enum shipped in `docs/pilot_validation_device_execution_report.md`.

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase1.integration|pilot.integration'
```
