# Pilot suggest mark boarded after ready or last call

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-suggest-boarded-1a1a`  
**Roadmap item:** 368

## Goal

When the driver marks ready for boarding or last call, prompt travelling passengers to mark that they have boarded, without inventing live GPS.

## Delivered

1. Trip card `suggestMarkBoarded` and `suggestMarkBoardedLabel`  
2. Home next-journey card shows the prompt and a confirm CTA when suggested  
3. Suggestion only appears while the passenger can still mark boarded  

## Deferred

Automatic passenger boarded marking from driver ready/last-call signals.

## Proof

```bash
cd backend && npx tsc --noEmit && npm test -- --testPathPattern='journeyTripCard'
dart analyze lib/data/models/journey.dart lib/features/home/home_screen.dart
```
