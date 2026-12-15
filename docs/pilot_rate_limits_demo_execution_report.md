# Pilot rate-limits facilitator demo

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-rate-limits-demo-1a1a`  
**Roadmap item:** 210

## Goal

Give facilitators a single smoke script that proves Retry-After headers, depleted counters, and the combined user plus IP metrics snapshot.

## Delivered

1. `backend/scripts/demo_pilot_rate_limits.sh` logs in, prints user/IP policy counts, trips `account-export` (5/min), asserts `Retry-After`, then shows remaining zero  
2. Pilot readiness quick path lists the new demo  
3. Future backend requirements truth-up for IP policies, IP snapshot and audit coverage guard  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
bash backend/scripts/demo_pilot_rate_limits.sh
```
