# Pilot request expiry notify execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-expiry-notify-1a1a`  
**Roadmap item:** 90

## Goal

When pending join requests expire, notify the requester instead of only writing an audit event.

## Delivered

1. `expirePendingRequests` emits a `joinRequest` notification to the requester  
2. Job result includes `notified` count; jobs catalog copy updated  
3. Unit test covers notify call  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='expireRequests'
```
