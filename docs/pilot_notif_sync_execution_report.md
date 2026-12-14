# Pilot notification sync execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-notif-sync-1a1a`  
**Roadmap item:** 89

## Goal

Stop backend mode inventing local notification rows that can duplicate or contradict server-authored notifications.

## Delivered

1. `_withNotification` refreshes from `GET /notifications` in backend mode  
2. `BackendNotificationRepository.create` no longer fabricates local IDs  
3. Mock mode still creates local notifications as before  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
dart analyze lib/features/state/app_controller.dart lib/data/repositories/backend_repositories.dart
```
