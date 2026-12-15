# Pilot pickup recognition note

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-pickup-note-1a1a`  
**Roadmap item:** 254

## Goal

Let organisers set a short public pickup recognition tip on the Circle so the trip card helps colleagues find the right person or vehicle, without sharing a home address or live GPS.

## Delivered

1. `pickupRecognitionNote` on `commute_circles`  
2. Circle settings PATCH accepts create, update and clear with a private-address heuristic  
3. Domain event `circle_pickup_note_updated` plus member notify  
4. Trip card field and summary line `Pickup tip: …`  
5. Flutter Circle details edit/clear and home next-journey display  

## Deferred

Live map tracking, photo recognition, and automatic vehicle plate OCR.

## Proof

```bash
cd backend && npx prisma migrate deploy && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|efficiencyMetrics|phase1.integration'
```
