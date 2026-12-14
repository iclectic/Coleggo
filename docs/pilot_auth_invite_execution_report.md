# Pilot auth invite wiring execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-auth-invite-1a1a`  
**Roadmap item:** 60

## Goal

Keep a workplace invitation code through account creation so email registration can attach the invite after workplace selection.

## Delivered

1. `pendingInvitationCode` on AppState (schema version 6)  
2. Invite redeem stores the code; email register sends it to `/auth/register-account`  
3. Auth screen note when an invite is pending  
4. Clear invite after successful social or email account creation  
5. Unit coverage for persistence and clear  
6. Docs / roadmap / README truth-up  

## Deferred

Live IdP / FCM credentials after human validation.

## Proof

```bash
flutter test test/data/app_state_auth_gate_test.dart
flutter analyze --no-fatal-infos
flutter test
```
