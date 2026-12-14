# Pilot social unlink and email bootstrap execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-social-unlink-1a1a`  
**Roadmap item:** 57

## Goal

Finish the consumer auth surface: unlink Google / Apple / Microsoft without dropping the last sign-in method, and allow lightweight email account creation on the Flutter auth screen before workplace verification.

## Delivered

1. `DELETE /auth/oauth/:provider/link` with last-method protection  
2. `POST /auth/register-account` for email + password + first name + worksite  
3. Flutter register mode on `/auth`  
4. Linked accounts Unlink action  
5. Integration coverage for unlink, last-method refusal and email bootstrap  
6. Facilitator demo script `backend/scripts/demo_pilot_social_oauth.sh`  
7. Docs / roadmap / README truth-up  

## Deferred

Live provider credentials, system browser redirects, and set-password for social-only accounts.

## Proof

```bash
cd backend && npm test -- --testPathPattern='socialOauth|social.integration'
bash backend/scripts/demo_pilot_social_oauth.sh
flutter analyze --no-fatal-infos
flutter test
```
