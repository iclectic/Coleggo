# Pilot waiting at pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-waiting-pickup-1a1a`  
**Roadmap item:** 236

## Goal

Let verified Circle members mark that they are waiting at the agreed public pickup, so the driver sees readiness without live GPS.

## Delivered

1. `POST /journeys/:id/waiting-at-pickup` with verification and active-member gate  
2. `waitingAtPickupAt` on attendances (also acknowledges the pickup if needed)  
3. Trip card fields `waitingAtPickupCount`, `waitingAtPickupByMe`, and `canMarkWaitingAtPickup`  
4. Driver/organiser notification when a colleague is waiting  
5. Home next-journey card action for members  

## Deferred

Live map tracking, continuous location sharing, and automatic geofenced waiting detection.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|phase1.integration'
```
