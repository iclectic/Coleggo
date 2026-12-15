# Pilot pause unverified Circle memberships

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-unverified-pause-1a1a`  
**Roadmap item:** 223

## Goal

Automatically pause Circle participation when workplace verification has lapsed, so unverified colleagues stop appearing as active members until they renew.

## Delivered

1. `pauseUnverifiedMemberships` job pauses active memberships with missing or expired verification  
2. Records `membership_paused` with reason `workplace_verification_lapsed` and notifies the member  
3. Manual trigger `POST /jobs/pause-unverified-memberships` plus catalogue entry  
4. Unit and phase 1 coverage  

## Deferred

Live IdP/FCM credentials after human validation (roadmap item 62).

## Proof

```bash
cd backend && npm test -- --testPathPattern='pauseUnverifiedMemberships|phase1.integration'
```
