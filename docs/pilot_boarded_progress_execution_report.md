# Pilot trip progress includes passenger boarded

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-boarded-progress-1a1a`  
**Roadmap item:** 243

## Goal

Show a clear "colleagues boarded" stage on the trip card progress ladder once members mark boarded, between pickup and commute underway, without live GPS.

## Delivered

1. `passengers_boarded` progress phase and step on the journey trip card  
2. Progress label and timing note when any colleague has boarded  
3. Six-step commute progress ladder including boarding  

## Deferred

Live occupancy sensors and automatic geofenced boarding detection.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|phase1.integration'
```
