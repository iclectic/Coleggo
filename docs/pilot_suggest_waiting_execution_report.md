# Pilot suggest waiting at pickup after driver arrival

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-suggest-waiting-1a1a`  
**Roadmap item:** 369

## Goal

When the driver marks arrival (or looking) at pickup, prompt passengers to mark that they are waiting, without inventing live GPS.

## Delivered

1. Trip card `suggestMarkWaitingAtPickup` and `suggestMarkWaitingAtPickupLabel`  
2. Home next-journey card shows the prompt and a confirm CTA when suggested  
3. Suggestion yields to boarding prompts once last call or ready-for-boarding is set  

## Deferred

Automatic waiting-at-pickup marking from driver arrival signals.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
