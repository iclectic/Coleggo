# Pilot telemetry diagnostics client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-telemetry-client-1a1a`

## Goal

Give facilitators a Flutter surface to inspect their crash/diagnostic intake and the mock OpenTelemetry span buffer.

## Delivered

1. `loadTelemetryEvents` / `loadTelemetryTraces` on the app controller.
2. Telemetry diagnostics screen with send-diagnostic, recent events and mock spans.
3. Settings link replacing the one-shot diagnostic-only tile.

## Out of scope

- Real OpenTelemetry collectors.
- Cross-user telemetry inspection (events remain scoped to the signed-in user).
