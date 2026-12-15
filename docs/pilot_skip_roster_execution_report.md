# Pilot skip roster on trip card

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-skip-roster-1a1a`  
**Roadmap item:** 255

## Goal

Show first names of colleagues who cannot make today’s pickup on the trip card, so drivers know who not to wait for without live GPS or private contact details.

## Delivered

1. Trip card `skippedTodayMembers` (profile id + first name)  
2. Human-readable `skippedTodayLabel` and summary-copy line  
3. Flutter next-journey card prefers the named roster label  

## Deferred

Full seat assignment lists, last-name exposure, and automatic no-show detection.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
