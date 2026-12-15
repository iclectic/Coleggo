# Pilot waiting-at-pickup roster

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-waiting-roster-1a1a`  
**Roadmap item:** 257

## Goal

Show first names of colleagues waiting at the agreed public pickup on the trip card, so drivers know who is ready without live GPS.

## Delivered

1. Trip card `waitingAtPickupMembers` (profile id + first name)  
2. Human-readable `waitingAtPickupLabel` and summary-copy line  
3. Flutter next-journey card prefers the named waiting label  

## Deferred

Live proximity detection and continuous location sharing.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
