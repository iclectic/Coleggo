# Pilot area fallback execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-area-fallback-1a1a`  
**Roadmap item:** 84

## Goal

Stop backend-mode home area pickers inventing MockData areas when the workplace catalog has not loaded yet.

## Delivered

1. `BackendWorkplaceRepository.getHomeAreas` / `corridorFor` no longer fall back to `MockData`  
2. Profile setup loads the workplace catalog before requiring an area selection  
3. Commute edit keeps the current area selectable even if the catalog has not yet refreshed  
4. Empty catalog surfaces as an empty picker instead of a silent mock list  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Local mock mode still uses `MockData` intentionally.

## Proof

```bash
dart analyze lib/data/repositories/backend_domain_repositories.dart \
  lib/features/profile/profile_setup_screen.dart \
  lib/features/commute/commute_form_screen.dart
```
