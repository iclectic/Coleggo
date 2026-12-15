# Pilot planned pickup and destination ETA labels

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-planned-eta-labels-1a1a`  
**Roadmap item:** 242

## Goal

Surface clear planned pickup-window and destination-arrival labels on the journey trip card so colleagues can read ETA-like times without implying live traffic GPS.

## Delivered

1. `plannedPickupLabel` and `plannedDestinationLabel` on the trip card  
2. Clock formatting helpers shared by the card builder  
3. Home next-journey card shows planned pickup window and destination arrival  
4. Timing note remains honest: Circle plan, not live ETA  

## Deferred

Live traffic ETA, driver GPS ETA, and in-app live map tracking.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|phase1.integration'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
