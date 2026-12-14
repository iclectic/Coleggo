# Pilot sign-out execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-sign-out-1a1a`  
**Roadmap item:** 59

## Goal

Add an explicit Sign out action that ends the device session, clears the local account cache, and returns to account sign-in while keeping the selected workplace.

## Delivered

1. `AppController.signOut()` clears backend tokens and local account state  
2. Settings “Sign out” with confirmation  
3. Widget coverage that the user lands on `/auth` with workplace retained  
4. Validation plan task update for sign out vs delete  
5. Docs / roadmap / README truth-up  

## Deferred

Live IdP / FCM credentials after human validation.

## Proof

```bash
flutter analyze --no-fatal-infos
flutter test test/features/sign_out_test.dart
flutter test
```
