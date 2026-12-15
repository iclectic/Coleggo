# Pilot passenger late to pickup

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-passenger-delay-1a1a`  
**Roadmap item:** 251

## Goal

Let verified Circle members declare a short late-to-pickup estimate in whole minutes so drivers see the delay on the trip card without claiming live traffic ETA or GPS tracking.

## Delivered

1. `passengerDelayedAt` and `passengerDelayMinutes` on attendances  
2. `POST /journeys/:id/passenger-delayed` and `POST /journeys/:id/clear-passenger-delay` with presets 5, 10, 15, 20, 30  
3. Waiting and boarded signals clear any late-to-pickup estimate  
4. Trip card fields for own delay, Circle summary, and clear action  
5. Domain audit `journey_passenger_delayed` / `journey_passenger_delay_cleared` and `passenger-delayed:` rate limit  
6. Home next-journey delay presets for members  

## Deferred

Live traffic ETA, automatic delay detection, and continuous GPS tracking.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
