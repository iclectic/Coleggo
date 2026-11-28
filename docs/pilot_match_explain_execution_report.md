# Pilot matching explainability client

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-match-explain-1a1a`

## Goal

Make server-side match scores inspectable: factor bars against published weight caps, positive reasons and limitations, refreshed from a single-match API.

## Delivered

1. `MATCH_WEIGHT_CAPS` exported and returned on match list/detail responses.
2. `GET /matches/:candidateProfileId` for a single explainable score.
3. Match details screen shows score breakdown bars and reloads explanation from the server in backend mode.

## Out of scope

- Exact home coordinates in the UI (approximate areas and corridors only).
- Changing scoring weights (caps are documentation of the current algorithm).
