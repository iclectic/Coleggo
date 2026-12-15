# Pilot phase-tuned soft stale thresholds

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-stale-phases-1a1a`  
**Roadmap item:** 318

## Goal

Tune soft stale warnings by trip phase so short-lived pickup micro-signals and passenger readiness marks warn sooner than longer-lived en-route or worksite ages.

## Delivered

1. `SIGNAL_STALE_MICRO_MINUTES` (10) for looking, last-call and ready-to-board  
2. `SIGNAL_STALE_READINESS_MINUTES` (15) for walking, waiting and spotted  
3. Default `SIGNAL_STALE_AFTER_MINUTES` (20) kept for other active trip ages  

## Deferred

Optional longer threshold for boarded and worksite-arrival marks once the commute is underway.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
```
