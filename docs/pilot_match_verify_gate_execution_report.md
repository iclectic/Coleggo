# Pilot match discovery workplace-verification gate

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-match-verify-gate-1a1a`  
**Roadmap item:** 216

## Goal

Only currently workplace-verified colleagues can discover each other in matching, so staff-led mailbox/SSO proof actually bounds the safety surface.

## Delivered

1. `GET /matches` and `GET /matches/:id` return 403 until the caller’s workplace verification is current  
2. Match candidates are limited to profiles with current workplace verification  
3. Phase 1 coverage for the blocked then verified path  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62). Circle join gates remain a follow-on if needed.

## Proof

```bash
cd backend && npm test -- --testPathPattern='phase1.integration'
```
