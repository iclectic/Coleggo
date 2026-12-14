# Pilot flagged message quiet notify execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-flagged-message-quiet-1a1a`  
**Roadmap item:** 113

## Goal

Stop peer notifications when Circle message body safety assessment auto-flags a send, so potentially sensitive content is not amplified to every member.

## Delivered

1. `POST /circles/:id/messages` notifies peers only when `deliveryState` is `stored`  
2. Auto-flagged messages still persist in the thread and still audit `message_sent`  
3. Phase 2 asserts passenger message-notification count is unchanged after a flagged send  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62). Account-create audit parity for full-profile register / OIDC remains optional follow-on.

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase2.integration'
```
