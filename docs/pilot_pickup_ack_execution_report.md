# Pilot journey pickup acknowledgement

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-pickup-ack-1a1a`  
**Roadmap item:** 226

## Goal

Let verified Circle members acknowledge the agreed pickup point for today’s journey, so colleagues can see agreement before travel without live GPS.

## Delivered

1. `POST /journeys/:id/acknowledge-meeting-point` with verification gate  
2. `meetingPointAcknowledgedAt` on attendance and ack counts on the trip card  
3. Home next-journey card can acknowledge pickup  
4. Phase 1 coverage  

## Deferred

Live map pins and traffic ETA via a UK map provider.

## Proof

```bash
cd backend && npm test -- --testPathPattern='journeyTripCard|domainEventType|rateLimit.test|phase1.integration|efficiencyMetrics'
```
