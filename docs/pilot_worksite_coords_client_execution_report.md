# Pilot Flutter worksite public coordinates

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-worksite-coords-client-1a1a`  
**Roadmap item:** 244

## Goal

Carry worksite public campus coordinates in the Flutter workplace catalogue so Circle and home Maps actions can open destination pins without relying only on the journey trip card.

## Delivered

1. `approxLatitude` / `approxLongitude` on Flutter `Worksite`  
2. Backend workplace catalogue mapping into the client  
3. Birmingham-area mock worksite pins for offline demos  
4. Home and Circle details prefer catalogue pins when trip-card coords are absent  

## Deferred

Live map SDK and automatic workplace geocoding.

## Proof

```bash
dart analyze lib/data/models/workplace.dart lib/features/home/home_screen.dart lib/features/circles/circle_details_screen.dart
```
