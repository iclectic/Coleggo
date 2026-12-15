# Pilot device GPS opt-in for journey location shares

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-device-gps-share-1a1a`  
**Roadmap item:** 372

## Goal

When a member opts in to share approximate location on an active journey, prefer a one-shot device fix (still coarsened on the server). Also let users detect their preferred city from the device.

## Delivered

1. `geolocator` dependency with Android coarse/fine and iOS when-in-use permission copy  
2. `DeviceLocationService` one-shot read (no continuous background tracking)  
3. Journey share toggle and **Update my pin** use device location when allowed, otherwise city/pickup fallback  
4. **Detect my city** on Your city screen via nearest curated city centre  
5. Privacy copy clarifies exact home addresses are never stored  

## Privacy

- When-in-use only; no background tracking  
- Server still coarsens coordinates (~500 m)  
- Sharing remains journey-only and opt-in  

## Deferred

Embedded interactive map with live peer markers (roadmap 373). **Done** (`docs/pilot_city_map_execution_report.md`).

## Proof

```bash
flutter test test/device_location_service_test.dart
flutter analyze --no-pub --no-fatal-infos
```
