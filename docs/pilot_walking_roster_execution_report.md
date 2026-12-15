# Pilot walking-to-pickup roster

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-walking-roster-1a1a`  
**Roadmap item:** 259

## Goal

Show first names of colleagues on the way to the agreed public pickup on the trip card, so drivers know who is approaching without live GPS.

## Delivered

1. Trip card `walkingToPickupMembers` (profile id + first name)  
2. Human-readable `walkingToPickupLabel` and summary-copy line  
3. Flutter next-journey card prefers the named walking label  

## Deferred

Live proximity detection and continuous location sharing.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
