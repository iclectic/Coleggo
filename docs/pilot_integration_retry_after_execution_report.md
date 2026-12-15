# Pilot integration Retry-After header coverage

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-integration-retry-after-1a1a`  
**Roadmap item:** 212

## Goal

Extend Retry-After header parity checks beyond hardening so phase and feature integration suites also require header and body wait guidance to match on HTTP 429.

## Delivered

1. Retry-After header assertions across phase1/2/3, pilot, push, social, profiles, observability and validation integration suites  
2. Body `retryAfterSeconds` asserted where a probe previously only checked status 429  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='integration'
```
