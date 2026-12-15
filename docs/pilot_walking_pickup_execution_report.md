# Pilot walking to pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-walking-pickup-1a1a`  
**Roadmap item:** 250

## Goal

Let verified Circle members mark that they are on the way to the agreed public pickup, so the driver sees early readiness without live GPS.

## Delivered

1. `POST /journeys/:id/walking-to-pickup` with verification and active-member gate  
2. `walkingToPickupAt` on attendances (also acknowledges the pickup if needed)  
3. Waiting and boarded signals also fill walking when missing  
4. Trip card fields `walkingToPickupCount`, `walkingToPickupByMe`, and `canMarkWalkingToPickup`  
5. Driver/organiser notification when a colleague is on the way  
6. Home next-journey card action for members  

## Deferred

Live map tracking, continuous location sharing, and automatic geofenced walking detection.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|phase1.integration|efficiencyMetrics'
```
