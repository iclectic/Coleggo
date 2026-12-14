# Pilot set-password execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-set-password-1a1a`  
**Roadmap item:** 58

## Goal

Let social-only accounts set an email password so they can unlink consumer OAuth providers without losing their last sign-in method.

## Delivered

1. `POST /auth/set-password` (create or change with current password when present)  
2. `GET /auth/oauth/identities` now includes `hasPassword` and `email`  
3. Flutter Linked accounts password card and dialog  
4. Integration coverage: set password then unlink; login with new password  
5. Docs / roadmap / README truth-up  

## Deferred

Live provider browser redirects and live IdP / FCM credentials after human validation.

## Proof

```bash
cd backend && npm test -- --testPathPattern='social.integration|socialOauth'
flutter analyze --no-fatal-infos
flutter test
```
