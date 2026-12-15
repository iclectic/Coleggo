# Pilot boarded roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-boarded-roster-1a1a`  
**Roadmap item:** 258

## Goal

Show first names of colleagues who have boarded on the trip card, so drivers know who is in the vehicle before leaving pickup, without live GPS.

## Delivered

1. Trip card `boardedMembers` (profile id + first name)  
2. Human-readable `boardedLabel` and summary-copy line  
3. Flutter next-journey card prefers the named boarded label  

## Deferred

Seat assignment maps and automatic door-close detection.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
