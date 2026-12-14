# Pilot legal hold worksite-lead guard execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-legal-hold-guard-1a1a`  
**Roadmap item:** 120

## Goal

Restrict legal hold list/place/release to Circle organisers (and drivers treated as lead) at the caller's worksite, matching invitation-code rotation privileges.

## Delivered

1. Shared `isWorksiteCircleLead` helper; `canManageLegalHolds` and `canRotateWorkplaceInvitation` reuse it  
2. Legal hold routes return HTTP 403 for non-leads; list payload includes `canManage`  
3. Phase 3 asserts passenger list denial and organiser manage success  
4. Flutter privacy screen hides place/release UI when `canManage` is false  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Invitation resolve audit shipped in `docs/pilot_invite_resolve_audit_execution_report.md`.

## Proof

```bash
cd backend && npm test -- --testPathPattern='workplaceAccess|phase3.integration'
```
