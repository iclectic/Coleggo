# Pilot soft stale warnings on active trip signal ages

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-stale-signal-1a1a`  
**Roadmap item:** 317

## Goal

Warn colleagues when an active manual trip signal is old enough that it may no longer reflect the current moment, without claiming live GPS freshness.

## Delivered

1. Shared soft threshold `SIGNAL_STALE_AFTER_MINUTES` (20 minutes)  
2. `composeSignalAgeLabel` optional `warnIfStale` appends `· may be out of date`  
3. Active pickup, readiness, delay, underway and worksite-arrival ages use the warning  
4. Historical marks (ack, skip, thanks, feedback, complete) stay age-only  

## Deferred

Per-signal stale thresholds tuned by phase (for example shorter for looking/last-call).

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
