# Pilot notification priority execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-notification-priority-1a1a`  
**Roadmap item:** 82

## Goal

Give in-app notifications a closed priority enum and emit server-side notifications for join, accept/decline, and backup nomination so backend mode does not rely on local-only inventing.

## Delivered

1. Prisma `NotificationPriority` (`normal`, `actionRequired`, `urgent`) on `Notification`  
2. `notifyUser` accepts optional priority (defaults to `normal`)  
3. Join notifies organisers; accept/decline notify the requester; backup nomination notifies the nominee  
4. Journey cancel uses `urgent`; confirmation and messages stay `normal`  
5. Flutter notification sync maps `priority` from the API  
6. Unit coverage for the closed priority set  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npx prisma generate && npm test -- --testPathPattern='notificationPriority|notificationTypes'
```
