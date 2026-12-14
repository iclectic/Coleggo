# Pilot match corridors execution report

**Date:** 14 December 2026  
**Branch:** `cursor/pilot-match-corridors-1a1a`  
**Roadmap item:** 87

## Goal

Stop client-side matching inventing MockData area corridors when a workplace catalog (mock or backend) is available.

## Delivered

1. `MatchingService` accepts an optional `corridorFor` lookup  
2. Providers wire `WorkplaceRepository.corridorFor` into matching  
3. Backend match fallback uses the same catalog-backed service  
4. Mock mode still falls back to `MockData.areaCorridors` when no lookup is supplied  

## Deferred

Live IdP / FCM credentials after human validation (roadmap item 62).

## Proof

```bash
dart analyze lib/data/services/matching_service.dart lib/features/state/providers.dart
```
