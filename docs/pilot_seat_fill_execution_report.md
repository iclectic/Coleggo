# Pilot trip card seat fill

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-seat-fill-1a1a`  
**Roadmap item:** 247

## Goal

Show Circle seat capacity against confirmed travellers and boarded colleagues on the journey trip card, without inventing live occupancy sensors.

## Delivered

1. `seatCapacity`, `confirmedCount`, and `seatFillLabel` on the trip card  
2. Composition helper for honest fill copy  
3. Home next-journey display of seat fill  

## Deferred

Automatic occupancy sensing and marketplace capacity auctions.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
